// Generado desde contracts/schemas. No editar a mano.

/**
 * @maxItems 200
 */
export type Ingredients = {
  name: string;
  qty: number;
  unit: string;
}[];
/**
 * @maxItems 100
 */
export type Steps = string[];

export interface Recipe {
  name: string;
  servings: number;
  minutes: number;
  ingredients: Ingredients;
  steps: Steps;
  /**
   * @maxItems 20
   */
  photoIds:
    | []
    | [string]
    | [string, string]
    | [string, string, string]
    | [string, string, string, string]
    | [string, string, string, string, string]
    | [string, string, string, string, string, string]
    | [string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [string, string, string, string, string, string, string, string, string, string, string, string, string, string]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ]
    | [
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string,
        string
      ];
  /**
   * Versiones anteriores (AC-07). Cada una vale para las comidas con fecha anterior a «until». La más antigua primero.
   *
   * @maxItems 20
   */
  revisions?:
    | []
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ]
    | [
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        },
        {
          version: number;
          until: string;
          name: string;
          servings: number;
          minutes: number;
          ingredients: Ingredients;
          steps: Steps;
        }
      ];
  color?:
    | "rojo"
    | "naranja"
    | "ambar"
    | "lima"
    | "verde"
    | "turquesa"
    | "celeste"
    | "azul"
    | "violeta"
    | "fucsia"
    | "rosa"
    | "gris";
}
