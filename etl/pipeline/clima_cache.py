"""Guarda o clima já calculado em um CSV pequeno (data/processed/clima_anual.csv).

Os ZIPs do INMET têm cerca de 100 MB por ano. Com este arquivo, a atualização semanal só
baixa os anos que ainda faltam.
"""
import csv

from . import config

COLUNAS = ["tipo", "nome", "ano", "temperatura_media_c", "precipitacao_mm"]


def _linhas():
    if not config.CLIMA_CACHE.exists():
        return []
    with open(config.CLIMA_CACHE, encoding="utf-8", newline="") as f:
        return list(csv.DictReader(f))


def anos():
    return {int(l["ano"]) for l in _linhas() if l["tipo"] == "PAIS"}


def carregar(conn):
    linhas = _linhas()
    with conn.cursor() as cur:
        for l in linhas:
            cur.execute(
                """INSERT INTO dado_climatico (localidade_id, ano, temperatura_media_c, precipitacao_mm, fonte)
                   SELECT id, %s, %s, %s, 'INMET' FROM localidade WHERE tipo = %s AND nome = %s
                   ON CONFLICT (localidade_id, ano, fonte) DO NOTHING""",
                (l["ano"], l["temperatura_media_c"] or None, l["precipitacao_mm"] or None, l["tipo"], l["nome"]))
    return len(linhas)


def salvar(conn):
    with conn.cursor() as cur:
        cur.execute(
            """SELECT l.tipo, l.nome, c.ano, c.temperatura_media_c, c.precipitacao_mm
               FROM dado_climatico c JOIN localidade l ON l.id = c.localidade_id
               ORDER BY l.tipo, l.nome, c.ano""")
        linhas = cur.fetchall()
    config.CLIMA_CACHE.parent.mkdir(parents=True, exist_ok=True)
    with open(config.CLIMA_CACHE, "w", encoding="utf-8", newline="") as f:
        w = csv.writer(f, lineterminator="\n")
        w.writerow(COLUNAS)
        w.writerows(linhas)
    return len(linhas)
