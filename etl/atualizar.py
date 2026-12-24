"""Atualização completa: baixa, confere, recalcula e gera os arquivos do site.

É o que o GitHub Actions roda toda semana (.github/workflows/atualizar-dados.yml).

    python etl/atualizar.py                     # tudo
    python etl/atualizar.py --sem-baixar        # só recalcula com os arquivos já existentes
    python etl/atualizar.py --clima-desde 2015  # busca mais anos de clima no INMET

Se algo estiver errado, termina com erro e NÃO troca os arquivos do site.
"""
import argparse
import os
import sys
import tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
sys.path[:0] = [str(RAIZ / "etl"), str(RAIZ / "backend")]

from pipeline import baixar, clima_cache, config, run_etl  # noqa: E402
from pipeline.common import conectar  # noqa: E402

DESTINO = RAIZ / "ecomonitor-frontend" / "public" / "dados"


def aviso(texto):
    print(f"::warning::{texto}" if os.getenv("GITHUB_ACTIONS") else f"AVISO: {texto}")


def baixar_prodes():
    biomas = baixar.baixar_biomas()
    estados = baixar.baixar_taxas_estaduais()
    baixar.conferir(biomas, baixar.ler_csv(config.PRODES_BIOMAS), len(baixar.BIOMAS), "PRODES por bioma")
    baixar.conferir(estados, baixar.ler_csv(config.PRODES_ESTADOS), baixar.ESTADOS_AMAZONIA_LEGAL,
                    "PRODES por estado")
    # só grava depois que os dois passaram na conferência
    baixar.gravar_csv(config.PRODES_BIOMAS, biomas, "bioma")
    baixar.gravar_csv(config.PRODES_ESTADOS, estados, "uf")
    return baixar.data_de_publicacao_inpe()


def baixar_clima(desde, pasta):
    faltando = baixar.anos_clima_faltando(clima_cache.anos(), desde)
    if not faltando:
        print("  [INMET] todos os anos encerrados já estão no projeto")
        return
    try:
        baixar.baixar_inmet(faltando, pasta)
    except Exception as e:  # sem o INMET, o desmatamento ainda pode ser atualizado
        for zip_ in pasta.glob("*.zip"):
            zip_.unlink()
        aviso(f"Não consegui baixar o clima ({e}). O site continua com o clima que já tinha.")


def main():
    p = argparse.ArgumentParser(description="Atualiza os dados do EcoMonitor")
    p.add_argument("--sem-baixar", action="store_true")
    p.add_argument("--clima-desde", type=int, default=2021)
    args = p.parse_args()

    os.environ.setdefault("DATABASE_URL", config.DATABASE_URL)  # usado pela API
    from pipeline.exportar import exportar

    publicado = None
    with tempfile.TemporaryDirectory() as tmp:
        config.INMET_DIR = Path(tmp)  # os ZIPs do repositório são do Git LFS e não são usados aqui
        if not args.sem_baixar:
            publicado = baixar_prodes()
            baixar_clima(args.clima_desde, config.INMET_DIR)
        if not run_etl.rodar(list(run_etl.ETAPAS)):
            sys.exit("O processamento falhou; os arquivos do site não foram alterados.")

    conn = conectar()
    try:
        clima_cache.salvar(conn)
    finally:
        conn.close()
    n = exportar(DESTINO, publicado)
    print(f"[site] {n} localidades exportadas para {DESTINO.relative_to(RAIZ)}")


if __name__ == "__main__":
    main()
