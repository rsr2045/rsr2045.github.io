
## Estrutura
    index.html              tela
    config.json             endereços dos serviços e posição inicial
    css/style.css           visual do painel
    js/main.js              mapa, GPS, navegação e botões
    js/themes.js            as skins (edite aqui para criar outras)
    js/icons.js             ícones SVG dos veículos
    js/map-style.js         camadas do mapa e prédios 3D
    js/geo.js               GPS e simulador
    js/search.js            busca de endereço (Nominatim)
    js/route.js             rota (OSRM) e instruções
    sw.js, manifest.webmanifest, icons/    instalar na tela inicial
    vendor/                 MapLibre GL JS e fontes (com licenças)

## Regras dos serviços gratuitos
- Nominatim: https://operations.osmfoundation.org/policies/nominatim/
  No máximo 1 busca por segundo somando todos os usuários; proibido autocompletar;
  resultados em cache; manter o crédito ao OpenStreetMap; identificar o app (o navegador
  envia o Referer); poder desligar (buscaAtiva: false no config.json). Não envie dados
  confidenciais na busca. O serviço pode bloquear ou mudar sem aviso.
- OSRM (router.project-osrm.org): servidor de demonstração, só para uso leve e não
  comercial, sem garantia de funcionar. Só calcula rota de carro.
- OpenFreeMap: mapa gratuito, sem chave.

## Limites
- Sem trânsito ao vivo, radares ou alertas.
- A tela precisa ficar ligada e o app aberto (o app tenta impedir o bloqueio).
- Precisa de internet.
- Alturas e endereços dependem do que está cadastrado no OpenStreetMap.

Atualiza skins do app

Co-Authored-By: Claude <noreply@anthropic.com>
