#!/bin/sh
# Rejeita coautoria ou autoria de assistente de IA.
# Uso: verificar-autoria.sh <arquivo-de-mensagem> | --historico
padrao='co-authored-by|claude|anthropic|generated with'

if [ "$1" = "--historico" ]; then
  texto=$(git log --format='%an <%ae>%n%cn <%ce>%n%B')
else
  texto=$(grep -v '^#' "$1")
fi

if printf '%s\n' "$texto" | grep -Eiq "$padrao"; then
  echo "Commit recusado: a autoria e a mensagem nao podem citar coautor ou assistente de IA." >&2
  exit 1
fi
