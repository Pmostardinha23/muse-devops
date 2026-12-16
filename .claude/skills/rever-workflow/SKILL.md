---
name: rever-workflow
description: Rever workflows do GitHub Actions quanto a permissões, segurança, fiabilidade e custo, sem editar ficheiros.
disable-model-invocation: true
---

# Revisão de workflows GitHub Actions

Revê apenas os workflows que eu indicar ou, se eu não indicar nenhum,
os ficheiros em `.github/workflows/`. Não edites nada nesta revisão.

Verifica, por esta ordem:

1. **Permissões** — `permissions` mínimas por workflow e por job;
   `GITHUB_TOKEN` com mais acesso do que o necessário é um achado.
2. **Supply chain** — actions de terceiros fixadas por tag móvel vs. SHA;
   imagem base e dependências sem verificação.
3. **Segredos** — segredos em logs, em artefactos ou passados a steps
   que não precisam deles; uso de `pull_request_target` com código não confiável.
4. **Fiabilidade** — triggers corretos, `concurrency` sem cancelar
   publicações na `main`, timeouts, cache com chaves corretas,
   artefactos e dependências entre jobs.
5. **Custo e tempo** — jobs redundantes, matrix maior do que o necessário,
   falta de cache onde há ganho real.
6. **Rollback** — referências imutáveis e caminho de reversão claro.

Formato da resposta, curto:

- Tabela com: severidade, ficheiro e linha, problema, correção proposta.
- Separa achados confirmados de suspeitas que precisam de verificação.
- Termina com a única correção que farias primeiro e porquê.
- Não inventes achados para encher a lista; se estiver bem, diz que está bem.
