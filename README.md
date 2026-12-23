# Rumo: navegação GPS com skins

## Rodar no computador
Na pasta do projeto:

    python -m http.server 8000      (no Windows também: py -m http.server 8000)

Abra http://localhost:8000. Não abra o index.html com duplo clique: não funciona.
No computador, use o botão TESTE para simular o carro andando depois de iniciar uma rota.

## Usar no celular (obrigatório ter HTTPS)
O navegador só libera o GPS em HTTPS. Abrir o IP do seu PC (http://192.168...) não serve.
Publique a pasta inteira, de graça, em um destes:
- Netlify Drop (app.netlify.com/drop): arraste a pasta. Crie a conta para o link não expirar.
- GitHub Pages: envie os arquivos para um repositório e ative Pages nas configurações.

Depois abra o link no celular e use "Adicionar à tela inicial".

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
