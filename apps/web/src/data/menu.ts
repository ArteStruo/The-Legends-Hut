/**
 * The Legends Hut menu, transcribed from the printed menu (Nov 2026).
 * All prices in LKR. This is seed data: once the API exists it is imported
 * once and then managed by staff from the admin dashboard.
 *
 * price: null means no price was supplied; the item is shown but cannot be ordered.
 */

export type MenuTag = "veg" | "spicy";

export type MenuVariant = { id: string; label: string; price: number };

export type MenuItem = {
  id: string;
  name: string;
  description?: string;
  price: number | null;
  variants?: MenuVariant[];
  tags?: MenuTag[];
  image?: string;
  popular?: boolean;
  available?: boolean;
};

export type MenuCategory = {
  id: string;
  name: string;
  note?: string;
  items: MenuItem[];
};

export type MenuSection = {
  id: string;
  name: string;
  categories: MenuCategory[];
};

type ItemInput = Omit<MenuItem, "id" | "name" | "price" | "variants"> & {
  variants?: { label: string; price: number }[];
};

const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const V: MenuTag[] = ["veg"];
const S: MenuTag[] = ["spicy"];

function category(
  name: string,
  items: [string, number | null, ItemInput?][],
  note?: string,
): MenuCategory {
  const id = slug(name);
  return {
    id,
    name,
    note,
    items: items.map(([itemName, price, opts = {}]) => {
      const itemId = `${id}--${slug(itemName)}`;
      const variants = opts.variants?.map((v) => ({
        id: slug(v.label),
        label: v.label,
        price: v.price,
      }));
      return {
        ...opts,
        id: itemId,
        name: itemName,
        price: variants ? variants[0].price : price,
        variants,
      };
    }),
  };
}

const regLarge = (regular: number, large: number) => ({
  variants: [
    { label: "Regular", price: regular },
    { label: "Large", price: large },
  ],
});

export const menu: MenuSection[] = [
  {
    id: "starters",
    name: "Soups, Salads & Starters",
    categories: [
      category(
        "Soup",
        [
          ["Vegetable Broth Soup", 650, { tags: V }],
          ["Cream of Vegetable Soup", 850, { tags: V }],
          ["Cream of Chicken Soup", 1100],
          ["Roasted Carrot Pumpkin Soup", 950, { tags: V }],
          ["Seafood Soup (Chowder)", 1350],
          ["Cream Corn Chicken Soup", 1250],
        ],
        "All soups served with garlic bread",
      ),
      category("Salad", [
        ["Creamy Potato Salad (Russian Salad)", 1250, { tags: V }],
        ["Classic Greek Salad", 1750, { tags: V }],
        [
          "Country Vegetable Salad",
          1150,
          { tags: V, image: "/images/garden-salad.jpg" },
        ],
        ["Tomato Cucumber Salad", 950, { tags: V }],
      ]),
      category("Appetizers", [
        ["Spring Rolls Vegetable (4 Pcs)", 350, { tags: V }],
        ["Spring Rolls Chicken (4 Pcs)", 450],
        ["Spring Rolls Fish (4 Pcs)", 500],
        ["Onion Rings", 750, { tags: V }],
        ["French Fries", 1100, { tags: V }],
        ["Potato Wedges", null, { tags: V }],
        ["Garlic Bread (6 Pcs)", 700, { tags: V }],
        ["Chicken Wings Buffalo Sauce (6 Pcs)", 1250, { tags: S }],
        ["Chicken Lollipops (6 Pcs)", 1250],
        ["Chicken Nuggets (8 Pcs)", 1100],
      ]),
    ],
  },
  {
    id: "rice",
    name: "Rice",
    categories: [
      category("Fried Rice", [
        ["Vegetable Fried Rice", null, { tags: V, ...regLarge(900, 1550) }],
        ["Egg Fried Rice", null, regLarge(900, 1550)],
        ["Chicken Fried Rice", null, regLarge(1300, 2350)],
        ["Seafood Fried Rice", null, regLarge(1600, 2950)],
        ["Mixed Fried Rice", null, regLarge(1800, 3350)],
        [
          "The Legends Hut Special Fried Rice",
          null,
          { tags: S, popular: true, ...regLarge(2000, 3750) },
        ],
      ]),
      category("Lump Rice", [["Lump Rice (Chicken)", 1450]]),
      category("Nasi Goreng", [
        ["Nasi Goreng Vegetable", 1050, { tags: V }],
        ["Chicken Nasi Goreng", 1450],
        ["Seafood Nasi Goreng", 1750],
        ["Mixed Nasi Goreng", 1950],
      ]),
      category("Garlic Rice", [
        ["Vegetable Garlic Rice", 1200, { tags: V }],
        ["Egg Garlic Rice", 1200],
        ["Chicken Garlic Rice", 1600],
        ["Fish Garlic Rice", 1950],
        ["Prawns Garlic Rice", 1950],
        ["Beef Garlic Rice", 2200],
        ["Pork Garlic Rice", 2200],
      ]),
      category("Biriyani", [
        ["Chicken Biriyani", 1600, { popular: true }],
        ["Prawns Biriyani", 1950],
        ["Fish Biriyani", 1950],
        ["Beef Biriyani", 2150],
        ["Mutton Biriyani", 2400],
      ]),
      category("Mongolian Rice", [
        ["Mongolian (Vegetable)", 1050, { tags: V }],
        ["Chicken Mongolian Rice", 1450],
        ["Seafood Mongolian Rice", 1750],
        ["Mixed Mongolian Rice", 1950],
      ]),
    ],
  },
  {
    id: "bites",
    name: "Bites",
    categories: [
      category("Devilled Dishes", [
        ["Devilled Chicken", 1450, { tags: S, popular: true }],
        ["Devilled Pork", 2450, { tags: S }],
        ["Devilled Beef", 2450, { tags: S }],
        ["Devilled Fish", 2350, { tags: S }],
        ["Devilled Prawns", 2350, { tags: S }],
        ["Devilled Sausage", 1800, { tags: S }],
      ]),
      category("Fried Specialties", [
        ["Fried Chicken with Garlic", 1650],
        ["Fried Beef", 2450],
        ["Fried Pork", 2450],
        ["Fried Fish", 2100],
        ["Fried Sausages", 1400],
      ]),
      category("Hot & Spicy Delights", [
        ["Hot Butter Prawns", 2600, { tags: S }],
        ["Hot Butter Mushroom", 1450, { tags: [...V, ...S] }],
        [
          "Hot Butter Cuttlefish",
          2600,
          { tags: S, image: "/images/batter-fried.jpg", popular: true },
        ],
        ["Spicy Chilli Chicken", 1450, { tags: S }],
        ["Spicy Chilli Beef", 2450, { tags: S }],
        ["Spicy Chilli Pork", 2450, { tags: S }],
        ["Spicy Chilli Fish", 2350, { tags: S }],
        ["Spicy Chilli Prawns", 2350, { tags: S }],
      ]),
      category("Classic & Comfort", [
        ["Sri Lankan Omelet with French Fries", 1150],
        ["Boiled Vegetable Platter", 1650, { tags: V }],
        ["5 Boiled Eggs", 800],
        ["Grilled Vegetable Platter", 1650, { tags: V }],
        ["Cheese Chicken Omelet with French Fries", 1450],
        ["Cheese Omelet with French Fries", 1250],
        ["Chicken Omelet with French Fries", 1250],
      ]),
      category("Special Bites", [
        ["Tandoori Chicken", 1850, { tags: S }],
        ["Chicken 65", 2100, { tags: S }],
        [
          "Cashew Nut",
          1950,
          { tags: [...V, ...S], image: "/images/devilled-cashew.jpg", popular: true },
        ],
        ["Crispy Fish", 2450],
        ["Pepper Pork", 2800, { tags: S }],
        ["Pepper Beef", 2800, { tags: S }],
        ["Pepper Chicken", 1750, { tags: S, image: "/images/food-trio.jpg" }],
        ["French Fries", 1100, { tags: V }],
        ["Chicken Stew", 1450],
        ["Beef Stew", 2450],
        ["Pork Stew", 2450],
        ["Fish Stew", 2350],
      ]),
      category("Fruit Platter", [
        ["Fruit Platter (Portion)", 1850, { tags: V }],
        ["Fruit Platter (Regular)", 3850, { tags: V }],
      ]),
    ],
  },
  {
    id: "grills",
    name: "Grills, BBQ & Platters",
    categories: [
      category("Chicken (Grilled)", [
        [
          "Grilled Chicken Breast in Pepper Sauce",
          2450,
          { description: "Served with potato wedges and grilled vegetables" },
        ],
        [
          "Parmesan Chicken Steak",
          2650,
          { description: "Served with grilled vegetables" },
        ],
      ]),
      category("Pork (Grilled)", [
        [
          "Grilled Pork Chop with Honey Glaze Sauce",
          2950,
          { description: "Served with grilled pineapple and boiled vegetables" },
        ],
      ]),
      category("Beef (Grilled)", [
        [
          "Grilled Beef Steak with Pepper Sauce",
          2950,
          { description: "Served with boiled vegetables and potato wedges" },
        ],
      ]),
      category("Fish (Grilled)", [
        [
          "Grilled Fish with Lemon Butter Sauce",
          2750,
          { description: "Served with boiled vegetables and potato wedges" },
        ],
        ["Fish and Chips with Tartar Sauce", 2450],
      ]),
      category("Prawns & Calamari", [
        [
          "Grilled Jumbo Prawns with Lemon Butter Sauce",
          2950,
          { description: "Served with boiled vegetables and potato wedges" },
        ],
        [
          "Grilled Calamari with Lemon Butter Sauce",
          2550,
          { description: "Served with boiled vegetables and potato wedges" },
        ],
      ]),
      category("BBQ Grill", [
        [
          "BBQ Whole Chicken Leg",
          1850,
          { description: "Served with salad and French fries" },
        ],
        ["BBQ Beef Steak", 3450],
        [
          "BBQ Jumbo Sausage",
          null,
          {
            variants: [
              { label: "Portion", price: 1350 },
              { label: "Single", price: 450 },
            ],
          },
        ],
        ["BBQ Chicken Kebabs", 650],
        [
          "BBQ Mixed Grilled Platter",
          4600,
          {
            description:
              "Chicken leg, pork chop, 2 sausages and garlic bread, served sizzling",
            popular: true,
          },
        ],
      ]),
      category("Sizzling Platters", [
        ["Seafood Sizzling Platter", 5250],
        ["Mixed Sizzling Platter", 9650],
      ]),
      category("Grill Platters", [
        ["Seafood Platter", 4250],
        ["Mixed Platter", 8650],
      ]),
    ],
  },
  {
    id: "sandwiches",
    name: "Sandwiches",
    categories: [
      category(
        "Sandwich",
        [
          ["Vegetable Sandwich", 1150, { tags: V }],
          ["Club Sandwich", 1450],
          ["Egg Sandwich", 1250],
        ],
        "Served with French fries and coleslaw salad",
      ),
    ],
  },
  {
    id: "desserts",
    name: "Desserts",
    categories: [
      category("Desserts", [
        [
          "Ice Cream (2 Scoops)",
          500,
          { tags: V, description: "Vanilla, chocolate, strawberry or mango" },
        ],
        ["Imorich Ice Cream (1 Scoop)", 500, { tags: V }],
        ["Watalappan (1 Piece)", 600],
        ["Brownie (1 Piece)", 350],
        ["Brownie with Ice Cream (1 Scoop)", 600],
        ["Caramel Pudding", 500],
        ["Banana Piches", 600], // TODO: confirm spelling with the owner
      ]),
    ],
  },
  {
    id: "drinks",
    name: "Drinks",
    categories: [
      category("Mojito", [
        ["Lime Mojito", 600],
        ["Watermelon Mojito", 600],
        ["Pineapple Mojito", 900],
        ["Grapes Mojito", 1000],
        ["Apple Mojito", 1000],
        ["Mango Mojito", 800],
        ["Black Currant Mojito", 800],
        ["The Legends Hut Special Mojito", 1200, { popular: true }],
        ["Passion Mojito", 650],
      ]),
      category("Milkshake", [
        ["Chocolate Milkshake", 700],
        ["Vanilla Milkshake", 700],
        ["Papaya Milkshake", 700],
        ["Strawberry Milkshake", 1050],
        ["Banana Milkshake", 750],
        ["Avocado Milkshake", 900],
        ["Mango Milkshake", 850],
        ["Brownie with Milkshake", 950],
      ]),
      category("Fresh Juice", [
        ["Passion Juice", 500],
        ["Mango Juice", 650],
        ["Watermelon Juice", 450],
        ["Papaya Juice", 450],
        ["Orange Juice", 650],
        ["Lime Juice", 450],
        ["Grapes Juice", 850],
        ["Apple Juice", 850],
        ["Strawberry Juice", 850],
        ["Avocado Juice", 650],
        ["Woodapple Drink", 650],
      ]),
      category("Soft Drinks (Bottled)", [
        ["EGB", 300],
        ["Tonic", 300],
        ["Orange Crush", 300],
        ["Mirinda", 300],
        ["Pepsi", 300],
        ["7 UP", 300],
        ["Necto", 300],
        ["Sprite", 300],
        ["Soda", 300],
        ["Ginger Ale", 300],
        ["Coca Cola", 300],
        ["Lemonade", 300],
      ]),
      category("Energy Drinks", [
        ["Sting", 250],
        ["Ride", 500],
      ]),
    ],
  },
];

export const allItems: MenuItem[] = menu.flatMap((s) =>
  s.categories.flatMap((c) => c.items),
);

export const itemsById = new Map(allItems.map((i) => [i.id, i]));

export const popularItems = allItems.filter((i) => i.popular);

export function isOrderable(item: MenuItem) {
  return item.available !== false && item.price !== null;
}
