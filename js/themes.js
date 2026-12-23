// Para criar uma skin nova: copie um bloco, troque o id e as cores.
// "vehicle" é uma chave de js/icons.js. Ela aparece sozinha no seletor.
export const THEMES = {
  vice: {
    name: 'Vice Neon', vehicle: 'car',
    ui: { bg: '#1d1b2e', fg: '#fff6ee', muted: '#b9b3d1', accent: '#ff5fa2', onAccent: '#1d1b2e', font: 'Righteous', radius: '14px' },
    map: {
      land: '#2b2a3a', green: '#1f6f5c', water: '#16c3c9', sand: '#f2d5a0',
      roadMinor: '#56546b', roadMajor: '#8b88a6', highway: '#ffb27a', casing: '#15141f', center: '#ffe27a', dash: null,
      buildings: ['#f7a8c4', '#8fe3d0', '#ffd0a1', '#b8b5ff'], buildingOpacity: 0.85, outline: null,
      label: '#ffffff', halo: '#1d1b2e', font: 'Noto Sans Bold',
      route: '#ff2e88', routeCasing: '#ffffff'
    }
  },
  blocky: {
    name: 'Blocky Craft', vehicle: 'cart',
    ui: { bg: '#3b3b3b', fg: '#ffffff', muted: '#cfcfcf', accent: '#7cc243', onAccent: '#10240a', font: 'VT323', radius: '0px' },
    map: {
      land: '#79b94a', green: '#4f8f2f', water: '#2f7be8', sand: '#dccb83',
      roadMinor: '#b4b4b4', roadMajor: '#d6d6d6', highway: '#f0f0f0', casing: '#4d4d4d', center: null, dash: null,
      buildings: ['#9a9a9a', '#8d6a45', '#b08a55', '#777f86'], buildingOpacity: 0.95, outline: null,
      label: '#ffffff', halo: '#222222', font: 'Noto Sans Bold',
      route: '#e0201b', routeCasing: '#ffffff'
    }
  },
  west: {
    name: 'Wild West', vehicle: 'horseshoe',
    ui: { bg: '#efe0bd', fg: '#3a2412', muted: '#7a6040', accent: '#8c2f17', onAccent: '#fff3da', font: 'Alegreya', titleFont: 'Rye', radius: '4px' },
    map: {
      land: '#e8d5a8', green: '#c2b077', water: '#9aab9c', sand: '#ddc188',
      roadMinor: '#a98a5b', roadMajor: '#86602f', highway: '#6b431d', casing: '#f6ead0', center: null, dash: [3, 1.5],
      buildings: ['#a9784a', '#8f613a', '#b98d5c', '#7d5433'], buildingOpacity: 0.9, outline: null,
      label: '#3a2412', halo: '#f3e4bf', font: 'Noto Sans Italic',
      route: '#a3200f', routeCasing: '#2b170a'
    }
  },
  cyber: {
    name: 'Cyber Grid', vehicle: 'jet',
    ui: { bg: '#0c0f14', fg: '#e8fbff', muted: '#7f97a5', accent: '#00e5ff', onAccent: '#001216', font: 'Chakra Petch', radius: '2px' },
    map: {
      land: '#0b0d11', green: '#0f1a18', water: '#061c2b', sand: '#14151a',
      roadMinor: '#2b3440', roadMajor: '#00bcd4', highway: '#ff2bd1', casing: '#000000', center: null, dash: null,
      buildings: ['#151a23', '#19202b', '#12161e', '#1d2330'], buildingOpacity: 0.78, outline: '#00e5ff',
      label: '#bff6ff', halo: '#000000', font: 'Noto Sans Regular',
      route: '#f6ff00', routeCasing: '#000000'
    }
  }
};
