"""Download, conferência e arquivos prontos do site (sem acessar a internet)."""
import http.server
import io
import json
import threading
import urllib.error
import zipfile
from datetime import date

import pytest

from pipeline import baixar, clima_cache, config
from tests.test_integracao import cliente, esperado, id_de  # noqa: F401  (fixtures)

LOIS = {"lois": [{"gid": 3, "name": "consunit", "loinames": [{"gid": 9, "loiname": "Parque"}]},
                 {"gid": 1, "name": "uf", "loinames": [{"gid": 10, "loiname": "Pará"},
                                                       {"gid": 11, "loiname": "Acre"}]}]}


def periodo(inicio, fim, *itens):
    return {"startDate": {"year": inicio, "month": 8, "day": 1}, "endDate": {"year": fim, "month": 7, "day": 31},
            "features": [{"loi": l, "loiname": n, "areas": [{"type": 1, "area": a}]} for l, n, a in itens]}


def ler(dados):
    return baixar.valores_por_ano(dados, *baixar.nomes_dos_estados(LOIS))


def test_soma_so_estados_e_ignora_unidades_de_conservacao():
    assert ler({"periods": [periodo(2024, 2025, (1, 10, 5.0), (1, 11, 2.0), (3, 9, 99.0))]}) == {
        (2025, "Pará"): 5.0, (2025, "Acre"): 2.0}


def test_periodo_de_dois_anos_e_dividido():
    # Caatinga 2006-2008 no INPE: 12.702,91 km² -> 6.351,46 por ano no projeto
    v = ler({"periods": [periodo(2006, 2008, (1, 10, 12702.91))]})
    assert v == {(2007, "Pará"): pytest.approx(6351.455), (2008, "Pará"): pytest.approx(6351.455)}


def test_bloco_de_2001_a_2004_e_dividido_por_quatro():
    # Pantanal: um valor único para 2000-2004; o projeto usa 1.000,06 km² em cada ano
    v = ler({"periods": [periodo(2000, 2004, (1, 10, 4000.24))]})
    assert v == {(ano, "Pará"): pytest.approx(1000.06) for ano in range(2001, 2005)}


def test_acumulado_historico_e_ignorado():
    assert ler({"periods": [periodo(1500, 2007, (1, 10, 657824.2))]}) == {}


def base():
    return {(a, b): 1000.0 for a in (2004, *range(2020, 2026)) for b in ("Pará", "Acre")}


@pytest.mark.parametrize("mudar, mensagem", [
    (lambda d: [d.pop(k) for k in list(d) if k[1] == "Acre"], "esperava 2"),
    (lambda d: d.pop((2022, "Pará")), "sumiram"),
    (lambda d: d.pop((2004, "Pará")), "sumiram"),
    (lambda d: d.update({(2022, "Pará"): 1300.0}), "mudou 30%"),
    (lambda d: d.update({(2022, "Pará"): -1.0}), "negativa"),
])
def test_conferencia_recusa_dados_estranhos(mudar, mensagem):
    novo = base()
    mudar(novo)
    with pytest.raises(baixar.DadosInvalidos, match=mensagem):
        baixar.conferir(novo, base(), 2, "teste")


def test_conferencia_aceita_ano_novo_revisao_pequena_e_ultimo_ano_preliminar():
    novo = {**base(), (2022, "Pará"): 1100.0, (2025, "Pará"): 1900.0, (2026, "Pará"): 10.0}
    baixar.conferir(novo, base(), 2, "teste")


def test_csv_vai_e_volta_no_formato_do_projeto(tmp_path):
    valores = {(2025, "Pará"): 12398.68, (2024, "Pará"): 0.0, (2025, "Acre"): 324.0}
    arquivo = tmp_path / "x.csv"
    baixar.gravar_csv(arquivo, valores, "uf")
    assert "2025;12.398,68;Pará" in arquivo.read_text(encoding="utf-8")
    assert baixar.ler_csv(arquivo) == valores


def test_csvs_atuais_do_projeto_passam_na_conferencia():
    for caminho, n in ((config.PRODES_BIOMAS, 6), (config.PRODES_ESTADOS, 9)):
        atual = baixar.ler_csv(caminho)
        baixar.conferir(atual, atual, n, caminho.name)


def test_taxas_estaduais_procura_o_arquivo_mais_recente(monkeypatch):
    pedidos = []

    def falso(url):
        pedidos.append(url.rsplit("/", 1)[-1])
        if "loinames" in url:
            return LOIS
        if "rates2026" in url:
            return {"periods": [periodo(2024, 2025, (1, 10, 2064.0))]}
        raise urllib.error.HTTPError(url, 404, "nao existe", {}, None)

    monkeypatch.setattr(baixar, "_json", falso)
    assert baixar.baixar_taxas_estaduais(date(2027, 3, 1)) == {(2025, "Pará"): 2064.0}
    assert pedidos[:3] == ["rates2028.json", "rates2027.json", "rates2026.json"]


@pytest.mark.parametrize("hoje, faltando", [(date(2026, 9, 30), []), (date(2026, 10, 1), [2026])])
def test_clima_so_busca_ano_encerrado(hoje, faltando):
    assert baixar.anos_clima_faltando({2024, 2025}, 2024, hoje) == faltando


def test_ano_em_que_faltam_biomas_fica_de_fora(tmp_path, monkeypatch):
    from pipeline.common import ano_max
    arquivo = tmp_path / "b.csv"
    baixar.gravar_csv(arquivo, {(2025, "Pampa"): 1.0, (2025, "Cerrado"): 1.0, (2026, "Cerrado"): 1.0}, "bioma")
    monkeypatch.setattr(config, "PRODES_BIOMAS", arquivo)
    assert ano_max() == 2025


def test_clima_em_cache_substitui_os_zips(conn, esperado, monkeypatch, tmp_path):  # noqa: F811
    from pipeline import agregados, etl_inmet
    consulta = "SELECT localidade_id, ano, temperatura_media_c, precipitacao_mm FROM dado_climatico ORDER BY 1, 2"

    def ler_banco():
        with conn.cursor() as cur:
            cur.execute(consulta)
            return cur.fetchall()
    antes = ler_banco()
    clima_cache.salvar(conn)
    with conn.cursor() as cur:
        cur.execute("DELETE FROM dado_climatico")
    monkeypatch.setattr(config, "INMET_DIR", tmp_path / "vazia")
    etl_inmet.executar(conn)
    agregados.executar(conn)
    assert ler_banco() == antes


def test_arquivos_do_site_iguais_a_api(cliente, tmp_path):  # noqa: F811
    from pipeline.exportar import exportar
    destino = tmp_path / "dados"
    exportar(destino, "2026-10-16")

    def arquivo(nome):
        return json.loads((destino / f"{nome}.json").read_text(encoding="utf-8"))

    def api(rota):
        d = cliente.get(f"/api/v1/{rota}").json()
        if isinstance(d, dict):
            d.pop("atualizado_em")
        return d

    pa = id_de(cliente, nome="Pará")
    assert sorted(arquivo("localidades"), key=lambda l: l["id"]) == sorted(api("localidades"), key=lambda l: l["id"])
    nomes = [l["nome"] for l in arquivo("localidades")]
    assert nomes[0] == "Brasil" and nomes.index("Pará") < nomes.index("Paraíba") < nomes.index("Paraná")
    assert arquivo("brasil")["overview"] == api("overview")
    assert arquivo("brasil")["projecao"] == api("projection")["geral"]
    assert arquivo(pa)["overview"] == api(f"overview?localidade={pa}")
    assert arquivo(pa)["projecao"] == api(f"projection?localidade={pa}")["regional"]
    assert arquivo(pa)["clima"]["historico"] == api(f"climate-correlation?localidade={pa}")
    assert arquivo(pa)["clima"]["5anos"] == api(f"climate-correlation?localidade={pa}&ano_inicio=2019&ano_fim=2023")
    assert len(arquivo(pa)["clima"]["1ano"]["serie"]) == 1

    # Pampa tem desmatamento e não tem clima; Roraima não tem nada
    assert arquivo(id_de(cliente, nome="Pampa"))["clima"] is None
    rr = id_de(cliente, nome="Roraima")
    assert not (destino / f"{rr}.json").exists()
    resumo = arquivo("resumo")
    assert rr not in resumo["com_dados"] and pa in resumo["com_dados"]
    assert resumo["ano_desmatamento"] == 2023 and resumo["publicado_inpe"] == "2026-10-16"
    assert resumo["mapa"]["estados"]["PA"] == arquivo(pa)["overview"]["kpis"][0]["area_desmatada_km2"]


class _ServidorQueCai(http.server.BaseHTTPRequestHandler):
    """Manda só um pedaço por conexão, como o portal do INMET em dias ruins."""
    conteudo = b""
    pedaco = 4000
    aceita_retomar = True
    pedidos: list = []

    def do_GET(self):
        faixa = self.headers.get("Range") if self.aceita_retomar else None
        inicio = int(faixa.split("=")[1].rstrip("-")) if faixa else 0
        self.pedidos.append(inicio)
        self.send_response(206 if faixa else 200)
        self.send_header("Content-Length", str(len(self.conteudo) - inicio))
        self.end_headers()
        self.wfile.write(self.conteudo[inicio:inicio + self.pedaco])

    def log_message(self, *_):
        pass


@pytest.fixture
def servidor():
    memoria = io.BytesIO()
    with zipfile.ZipFile(memoria, "w") as z:
        z.writestr("a.csv", "x" * 10000)
    _ServidorQueCai.conteudo = memoria.getvalue()
    _ServidorQueCai.pedidos = []
    _ServidorQueCai.aceita_retomar = True
    s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), _ServidorQueCai)
    threading.Thread(target=s.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{s.server_port}/2026.zip"
    s.shutdown()


def test_download_cortado_continua_de_onde_parou(servidor, tmp_path):
    baixar.baixar_arquivo(servidor, tmp_path / "a.zip", espera=0)
    assert (tmp_path / "a.zip").read_bytes() == _ServidorQueCai.conteudo
    assert _ServidorQueCai.pedidos == [0, 4000, 8000]


def test_download_que_nunca_termina_da_erro(servidor, tmp_path):
    _ServidorQueCai.aceita_retomar = False
    with pytest.raises(baixar.DadosInvalidos, match="não baixou inteiro"):
        baixar.baixar_arquivo(servidor, tmp_path / "a.zip", tentativas=3, espera=0)
