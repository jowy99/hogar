// Generado por scripts/temas.mjs: no editar a mano.
export type Skin = 'postal' | 'mosaico' | 'revista'
export interface Look { id: string; skin: Skin; label: string; bg: string; bgDark: string; swatch: string[]; swatchDark: string[] }
export const LOOKS: Look[] = [
  {
    "id": "costa",
    "skin": "postal",
    "label": "Costa",
    "bg": "#eeeff3",
    "bgDark": "#07080a",
    "swatch": [
      "#8FD3E8",
      "#FBE3C8",
      "#3E9DB8"
    ],
    "swatchDark": [
      "#0E2340",
      "#2A5878",
      "#174560"
    ]
  },
  {
    "id": "bosque",
    "skin": "postal",
    "label": "Bosque",
    "bg": "#eeeff1",
    "bgDark": "#070909",
    "swatch": [
      "#CFE5C4",
      "#FBF0C9",
      "#62A065"
    ],
    "swatchDark": [
      "#132A2A",
      "#3A6450",
      "#1F4732"
    ]
  },
  {
    "id": "lavanda",
    "skin": "postal",
    "label": "Lavanda",
    "bg": "#efeef4",
    "bgDark": "#08080b",
    "swatch": [
      "#D9C8F3",
      "#FFDCD2",
      "#8E6CC7"
    ],
    "swatchDark": [
      "#1B1440",
      "#6A4590",
      "#38276A"
    ]
  },
  {
    "id": "citrico",
    "skin": "mosaico",
    "label": "Cítrico",
    "bg": "#f0eff0",
    "bgDark": "#090808",
    "swatch": [
      "#9A5200",
      "#f0eff0",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#FFBF4D",
      "#090808",
      "#1C1C1F"
    ]
  },
  {
    "id": "sorbete",
    "skin": "mosaico",
    "label": "Sorbete",
    "bg": "#f1eef2",
    "bgDark": "#0a0809",
    "swatch": [
      "#A83260",
      "#f1eef2",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#FF9DB8",
      "#0a0809",
      "#1C1C1F"
    ]
  },
  {
    "id": "oceano",
    "skin": "mosaico",
    "label": "Océano",
    "bg": "#eeeff4",
    "bgDark": "#07080b",
    "swatch": [
      "#0B5FC4",
      "#eeeff4",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#6DB3FF",
      "#07080b",
      "#1C1C1F"
    ]
  },
  {
    "id": "azafran",
    "skin": "mosaico",
    "label": "Azafrán",
    "bg": "#f1eff1",
    "bgDark": "#090808",
    "swatch": [
      "#B0470C",
      "#f1eff1",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#FFAB5C",
      "#090808",
      "#1C1C1F"
    ]
  },
  {
    "id": "oliva",
    "skin": "mosaico",
    "label": "Oliva",
    "bg": "#eeeff0",
    "bgDark": "#080908",
    "swatch": [
      "#4B611A",
      "#eeeff0",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#BBD26E",
      "#080908",
      "#1C1C1F"
    ]
  },
  {
    "id": "cobalto",
    "skin": "mosaico",
    "label": "Cobalto",
    "bg": "#edeff4",
    "bgDark": "#07080b",
    "swatch": [
      "#1D44C4",
      "#edeff4",
      "#FFFFFF"
    ],
    "swatchDark": [
      "#93AEFF",
      "#07080b",
      "#1C1C1F"
    ]
  }
]
export const RECIPE_COLORS = ["rojo","naranja","ambar","lima","verde","turquesa","celeste","azul","violeta","fucsia","rosa","gris"] as const
export type RecipeColor = (typeof RECIPE_COLORS)[number]
