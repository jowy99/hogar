// Generado por scripts/temas.mjs: no editar a mano.
export type Skin = 'postal' | 'mosaico' | 'revista'
export interface Look { id: string; skin: Skin; label: string; bg: string; bgDark: string; swatch: string[]; swatchDark: string[] }
export const LOOKS: Look[] = [
  {
    "id": "costa",
    "skin": "postal",
    "label": "Costa",
    "bg": "#EAF4F6",
    "bgDark": "#12293A",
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
    "bg": "#F0F4EA",
    "bgDark": "#18281D",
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
    "bg": "#F5F1FA",
    "bgDark": "#231B3D",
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
    "bg": "#FFFDF7",
    "bgDark": "#2A2721",
    "swatch": [
      "#FFC93C",
      "#FF8D5C",
      "#A8E06C"
    ],
    "swatchDark": [
      "#F2BC35",
      "#F0804F",
      "#97CE5E"
    ]
  },
  {
    "id": "sorbete",
    "skin": "mosaico",
    "label": "Sorbete",
    "bg": "#FFF8FA",
    "bgDark": "#321F2E",
    "swatch": [
      "#FFB3C7",
      "#FFCF9E",
      "#C7B8FF"
    ],
    "swatchDark": [
      "#F49DB5",
      "#F2BD88",
      "#B5A4F2"
    ]
  },
  {
    "id": "oceano",
    "skin": "mosaico",
    "label": "Océano",
    "bg": "#F7FBFF",
    "bgDark": "#172A45",
    "swatch": [
      "#7CC6FF",
      "#FFD98A",
      "#8EE3D0"
    ],
    "swatchDark": [
      "#69B4EE",
      "#EEC673",
      "#79CFBC"
    ]
  },
  {
    "id": "azafran",
    "skin": "revista",
    "label": "Azafrán",
    "bg": "#FFFEFB",
    "bgDark": "#2B2116",
    "swatch": [
      "#F3A52B",
      "#FFFEFB",
      "#A34410"
    ],
    "swatchDark": [
      "#8A4B0A",
      "#2B2116",
      "#F8B34A"
    ]
  },
  {
    "id": "oliva",
    "skin": "revista",
    "label": "Oliva",
    "bg": "#FDFEF9",
    "bgDark": "#21271A",
    "swatch": [
      "#5E7426",
      "#FDFEF9",
      "#4B611A"
    ],
    "swatchDark": [
      "#3B4A17",
      "#21271A",
      "#BBD26E"
    ]
  },
  {
    "id": "cobalto",
    "skin": "revista",
    "label": "Cobalto",
    "bg": "#FCFDFF",
    "bgDark": "#18213A",
    "swatch": [
      "#2450DB",
      "#FCFDFF",
      "#1D44C4"
    ],
    "swatchDark": [
      "#1B3798",
      "#18213A",
      "#93AEFF"
    ]
  }
]
export const RECIPE_COLORS = ["rojo","naranja","ambar","lima","verde","turquesa","celeste","azul","violeta","fucsia","rosa","gris"] as const
export type RecipeColor = (typeof RECIPE_COLORS)[number]
