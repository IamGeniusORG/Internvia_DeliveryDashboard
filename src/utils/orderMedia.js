const KEYWORD_IMAGE_MAP = [
  { pattern: /biryani|arsalan|oudh/i, src: '/images/dish-biryani.jpg' },
  { pattern: /sushi|sakura|japanese/i, src: '/images/dish-sushi.jpg' },
  { pattern: /salmon|teriyaki/i, src: '/images/dish-shrimp.jpg' },
  { pattern: /pasta|penne|napoli|italian|arrabbiata/i, src: '/images/dish-pasta.jpg' },
  { pattern: /paneer|copper handi|dhaba/i, src: '/images/dish-paneer.jpg' },
  { pattern: /curry|handi|mughlai/i, src: '/images/dish-curry.jpg' },
  { pattern: /salad|fresh bowl|healthy/i, src: '/images/dish-salad.jpg' },
  { pattern: /enchilada|taco|salsa|mexican/i, src: '/images/dish-tacos.jpg' },
  { pattern: /soup|broth/i, src: '/images/dish-soup.jpg' },
  { pattern: /kebab|tzatziki/i, src: '/images/dish-kebab.jpg' },
  { pattern: /pancake/i, src: '/images/dish-pancake.jpg' },
  { pattern: /brownie|midnight cocoa/i, src: '/images/dish-brownie.jpg' },
  { pattern: /ice cream|sundae|cocoa cake/i, src: '/images/dish-icecream.jpg' },
  { pattern: /momo|dumpling/i, src: '/images/dish-momos.jpg' },
  { pattern: /pizza|ny pizza|domino/i, src: '/images/dish-pizza.jpg' },
  { pattern: /burger|smash|mcdonald/i, src: '/images/dish-burger.jpg' },
  { pattern: /chicken|kfc|grill|tandoor/i, src: '/images/dish-chicken.jpg' },
  { pattern: /waffle|dessert|haldiram/i, src: '/images/dish-dessert.jpg' },
  { pattern: /chai|roll|kathi|subway|snack/i, src: '/images/dish-roll.jpg' },
  { pattern: /chow|wok|fried rice|china|noodle/i, src: '/images/dish-friedrice.jpg' },
  { pattern: /kasturi|thali|bengali|green bowl/i, src: '/images/dish-thali.jpg' },
];

export const getOrderThumbnail = (restaurantName = '') => {
  const match = KEYWORD_IMAGE_MAP.find((entry) =>
    entry.pattern.test(restaurantName)
  );
  return match ? match.src : '/images/dish-biryani.jpg';
};
