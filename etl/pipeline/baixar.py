"""Baixa os dados públicos usados pelo EcoMonitor e confere se fazem sentido.

* INPE (TerraBrasilis): os mesmos arquivos JSON que alimentam o painel oficial do PRODES.
* INMET: um ZIP por ano civil com as estações automáticas.
"""
import json
import shutil
import time
import urllib.error
import urllib.request
import zipfile
from datetime import date
from pathlib import Path

from .common import para_longo, ler_tabela

INPE = "https://terrabrasilis.dpi.inpe.br/app/prodes/dashboard/deforestation/files"
INMET = "https://portal.inmet.gov.br/uploads/dadoshistoricos"

# nome do arquivo no INPE -> nome do bioma no projeto
BIOMAS = {"amazon": "Amazônia", "caatinga": "Caatinga", "cerrado": "Cerrado",
          "mata_atlantica": "Mata Atlântica", "pampa": "Pampa", "pantanal": "Pantanal"}
ESTADOS_AMAZONIA_LEGAL = 9

# O INPE revisa a série de vez em quando. Uma mudança maior que esta em um ano já
# publicado provavelmente é erro no arquivo, então a atualização para e pede conferência.
MUDANCA_MAXIMA = 0.25


class DadosInvalidos(Exception):
    """Os arquivos baixados não passaram na conferência."""


# ------------------------------------------------------------------ download
def _abrir(url, tentativas=4, espera=5):
    for n in range(1, tentativas + 1):
        try:
            pedido = urllib.request.Request(url, headers={"User-Agent": "EcoMonitor/1.0"})
            return urllib.request.urlopen(pedido, timeout=120)
        except urllib.error.HTTPError as e:
            if e.code < 500 or n == tentativas:
                raise
        except (urllib.error.URLError, TimeoutError):
            if n == tentativas:
                raise
        time.sleep(espera * n)


def _json(url):
    with _abrir(url) as r:
        return json.load(r)


# ------------------------------------------------------------------ INPE
def nomes_dos_estados(loinames):
    uf = next(l for l in loinames["lois"] if l["name"] == "uf")
    return uf["gid"], {l["gid"]: l["loiname"] for l in uf["loinames"]}


def valores_por_ano(dados, id_uf, nomes):
    """{(ano, estado): km²}. Mapeamento bienal é dividido igualmente entre os dois anos."""
    saida = {}
    for periodo in dados["periods"]:
        inicio, fim = periodo["startDate"]["year"], periodo["endDate"]["year"]
        n_anos = fim - inicio
        if not 1 <= n_anos <= 2:  # acumulado histórico ("até 2000"), não é taxa anual
            continue
        for item in periodo["features"]:
            if item["loi"] != id_uf or item["loiname"] not in nomes:
                continue
            area = sum(a["area"] for a in item["areas"])
            for ano in range(inicio + 1, fim + 1):
                chave = (ano, nomes[item["loiname"]])
                saida[chave] = saida.get(chave, 0.0) + area / n_anos
    return saida


def baixar_biomas():
    total = {}
    for arquivo, bioma in BIOMAS.items():
        id_uf, nomes = nomes_dos_estados(_json(f"{INPE}/config/loinames/prodes_{arquivo}.json"))
        for (ano, _), area in valores_por_ano(_json(f"{INPE}/data/prodes_{arquivo}.json"), id_uf, nomes).items():
            total[ano, bioma] = total.get((ano, bioma), 0.0) + area
    return total


def baixar_taxas_estaduais(hoje=None):
    """Taxas oficiais da Amazônia Legal. O nome do arquivo leva o ano da última taxa."""
    ano_atual = (hoje or date.today()).year
    for ano in range(ano_atual + 1, ano_atual - 4, -1):
        try:
            dados = _json(f"{INPE}/rates{ano}.json")
            break
        except urllib.error.HTTPError as e:
            if e.code != 404:
                raise
    else:
        raise DadosInvalidos("Não encontrei o arquivo de taxas estaduais no INPE.")
    id_uf, nomes = nomes_dos_estados(_json(f"{INPE}/config/loinames/prodes_legal_amazon.json"))
    return valores_por_ano(dados, id_uf, nomes)


def data_de_publicacao_inpe():
    return _json(f"{INPE}/last_update_date.json").get("last_date")


# ------------------------------------------------------------------ CSV e conferência
def ler_csv(caminho: Path):
    if not caminho.exists():
        return {}
    df = para_longo(ler_tabela(caminho))
    return {(int(r.ano), str(r.local)): float(r.valor) for r in df.itertuples()}


def _br(valor):
    return f"{valor:,.2f}".replace(",", "_").replace(".", ",").replace("_", ".")


def gravar_csv(caminho: Path, valores, coluna):
    linhas = sorted(valores.items(), key=lambda kv: (kv[0][1], -kv[0][0]))
    caminho.write_text(
        "\n".join([f"year;area km²;{coluna}", *(f"{a};{_br(v)};{nome}" for (a, nome), v in linhas)]) + "\n",
        encoding="utf-8")


def conferir(novo, antigo, esperados, rotulo):
    """Levanta DadosInvalidos se o arquivo novo estiver incompleto ou muito diferente do atual."""
    nomes = {nome for _, nome in novo}
    if len(nomes) != esperados:
        raise DadosInvalidos(f"{rotulo}: vieram {len(nomes)} localidades, esperava {esperados}.")
    if any(v < 0 for v in novo.values()):
        raise DadosInvalidos(f"{rotulo}: há área negativa.")
    if not antigo:
        return
    faltando = sorted(k for k in antigo if k not in novo and k[0] >= 2008)
    if faltando:
        raise DadosInvalidos(f"{rotulo}: sumiram dados que já existiam, ex.: {faltando[:3]}.")
    ultimo = max(ano for ano, _ in antigo)
    for (ano, nome), valor in antigo.items():
        # o ano mais recente ainda é preliminar e pode mudar bastante
        if ano < 2008 or ano >= ultimo or valor < 50:
            continue
        mudanca = abs(novo[ano, nome] - valor) / valor
        if mudanca > MUDANCA_MAXIMA:
            raise DadosInvalidos(
                f"{rotulo}: {nome} em {ano} mudou {mudanca:.0%} ({valor:.0f} -> {novo[ano, nome]:.0f} km²).")


# ------------------------------------------------------------------ INMET
def anos_clima_faltando(anos_no_cache, desde, hoje=None):
    """Anos PRODES (agosto a julho) já encerrados que ainda não temos.

    Espera até outubro para o INMET ter publicado julho com folga.
    """
    hoje = hoje or date.today()
    ultimo = hoje.year if hoje.month >= 10 else hoje.year - 1
    return [a for a in range(desde, ultimo + 1) if a not in anos_no_cache]


def baixar_inmet(anos_prodes, destino: Path):
    """O ano PRODES N precisa dos ZIPs de N-1 (agosto a dezembro) e N (janeiro a julho)."""
    destino.mkdir(parents=True, exist_ok=True)
    for ano in sorted({a for n in anos_prodes for a in (n - 1, n)}):
        arquivo = destino / f"{ano}.zip"
        print(f"  [INMET] baixando {ano}...")
        with _abrir(f"{INMET}/{ano}.zip") as r, open(arquivo, "wb") as f:
            shutil.copyfileobj(r, f)
        if not zipfile.is_zipfile(arquivo):
            raise DadosInvalidos(f"INMET: o arquivo de {ano} veio corrompido.")
