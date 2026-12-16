---
name: preparar-pr
description: Preparar uma alteração para pull request no muse-devops, com verificações locais, revisão do diff e descrição do PR.
disable-model-invocation: true
---

# Preparar pull request

Prepara a alteração atual para PR. Não faças merge. Não faças push nem
cries o PR sem eu confirmar explicitamente.

1. Confirma a branch atual. Se estiveres na `main`, para e diz-me.
2. Mostra um resumo do diff (`git diff --stat`) e lê apenas os ficheiros
   alterados. Assinala qualquer alteração fora do objetivo da tarefa.
3. Corre as verificações relevantes e mostra só o resultado essencial:
   testes, lint, `actionlint` se tocaste em workflows,
   `kubeconform` se tocaste em manifestos Kubernetes.
   Se um check falhar, diagnostica a causa antes de propor correções.
4. Confirma que não há segredos, dados pessoais nem dados da empresa
   no diff.
5. Escreve a descrição do PR em português europeu:
   - o que muda e porquê;
   - como foi verificado, com comandos e resultados;
   - risco e rollback;
   - o que aprendi com esta alteração, numa frase que eu possa defender
     numa entrevista.
6. Termina com a lista dos checks obrigatórios que têm de ficar verdes
   antes do merge e pergunta-me se queres que eu avance para push e PR.
