"""Gera os arquivos JSON que o site publicado lê (ecomonitor-frontend/public/dados).

Usa as próprias funções da API, então os números são iguais aos de /api/v1. Com os
arquivos prontos, o site não espera servidor nem banco de dados para mostrar a tela.

    brasil.json, <id>.json   tudo o que as telas mostram para uma localidade
    localidades.json         lista dos filtros
    resumo.json              datas, localidades com dados e valores do mapa
"""
import json
import shutil
from datetime import datetime, timezone
from pathlib import Path

from fastapi import HTTPException

from app.routers.climate import climate_correlation
from app.routers.localidades import listar_localidades
from app.routers.overview import overview
from app.routers.projection import projection

from .common import normalizar


def _json(modelo):
    dados = modelo.model_dump(mode="json")
    dados.pop("atualizado_em", None)  # a data fica só em resumo.json
    return dados


def _ou_nada(funcao, **parametros):
    try:
        return _json(funcao(**parametros))
    except HTTPException as e:
        if e.status_code == 404:
            return None
        raise


def _clima(loc_id):
    completo = _ou_nada(climate_correlation, localidade=loc_id, ano_inicio=None, ano_fim=None)
    if completo is None:
        return None
    ultimo = completo["serie"][-1]["ano"]
    janelas = {nome: _ou_nada(climate_correlation, localidade=loc_id, ano_inicio=ultimo - n + 1, ano_fim=ultimo)
               for nome, n in (("1ano", 1), ("5anos", 5))}
    return {"historico": completo, **janelas}


def _localidade(loc):
    pais = loc["tipo"] == "PAIS"
    geral = _ou_nada(overview, localidade=loc["id"], ano_inicio=None, ano_fim=None)
    if geral is None:
        return None
    projecao = _ou_nada(projection, localidade=loc["id"], horizonte=None)
    return {
        "overview": geral,
        "clima": _clima(loc["id"]),
        "projecao": projecao and projecao["geral" if pais else "regional"],
    }


def _gravar(caminho: Path, dados):
    caminho.write_text(json.dumps(dados, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def exportar(destino: Path, publicado_inpe=None, agora=None):
    # ordem fixa: a do banco muda conforme a configuração de idioma do servidor
    tipos = ["PAIS", "ESTADO", "BIOMA"]
    localidades = sorted((dict(l) for l in listar_localidades()),
                         key=lambda l: (tipos.index(l["tipo"]), normalizar(l["nome"])))
    conteudo = {l["id"]: _localidade(l) for l in localidades}
    brasil = next(l for l in localidades if l["tipo"] == "PAIS")
    if conteudo[brasil["id"]] is None:
        raise RuntimeError("O Brasil ficou sem dados; nada foi exportado.")

    # Escreve tudo em uma pasta ao lado e só então troca: nunca fica pela metade.
    provisorio = destino.with_name(destino.name + ".novo")
    shutil.rmtree(provisorio, ignore_errors=True)
    provisorio.mkdir(parents=True)
    for loc in localidades:
        if conteudo[loc["id"]] is not None:
            nome = "brasil" if loc is brasil else loc["id"]
            _gravar(provisorio / f"{nome}.json", conteudo[loc["id"]])
    _gravar(provisorio / "localidades.json", localidades)

    ano = conteudo[brasil["id"]]["overview"]["kpis"][0]["ano_referencia"]
    mapa = {}
    for loc in localidades:
        dados = conteudo[loc["id"]]
        if loc["tipo"] == "ESTADO" and dados:
            area = next((p["area_km2"] for p in dados["overview"]["serie_historica"] if p["ano"] == ano), None)
            if area is not None:
                mapa[loc["sigla_uf"]] = area
    clima = conteudo[brasil["id"]]["clima"]
    _gravar(provisorio / "resumo.json", {
        "verificado_em": (agora or datetime.now(timezone.utc)).isoformat(timespec="seconds"),
        "publicado_inpe": publicado_inpe,
        "ano_desmatamento": ano,
        "ano_clima": clima and clima["historico"]["serie"][-1]["ano"],
        "com_dados": [i for i, d in conteudo.items() if d is not None],
        "mapa": {"ano": ano, "estados": mapa},
    })
    shutil.rmtree(destino, ignore_errors=True)
    provisorio.rename(destino)
    return sum(d is not None for d in conteudo.values())
