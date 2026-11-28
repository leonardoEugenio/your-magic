#!/usr/bin/env bash
# Registra o merge driver de .spec/verification/sinais.json neste clone.
#
# O git não permite que um .gitattributes sozinho instale um comando a ser
# executado (seria um vetor de execução de código vindo de um clone) — o
# driver precisa ser registrado localmente, uma vez por clone/máquina.
# .gitattributes já aponta o arquivo para o driver `onp-sinais`; este
# script só ensina o git local o que esse nome significa. Rode-o de novo a
# qualquer momento — é idempotente.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

git config merge.onp-sinais.name "onp-spec: merge semântico de sinais.json (soma de deltas, min/max de timestamps)"
git config merge.onp-sinais.driver "node scripts/git/merge-onp-sinais.mjs %O %A %B"

echo "merge driver 'onp-sinais' registrado neste clone."
