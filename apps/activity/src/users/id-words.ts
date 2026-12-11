// Plan 029, unit DU1 (docs/plans/2026-12-10-029-feat-demo-users-and-shared-records-plan.md, DU-D1): the fixed word
// list a user id is made from (users/id.ts). 344 words, sorted, lower case a-z, 3 to 8 letters.
//
// Where the list came from: written by hand for this unit (2026-12-10), not taken from any published list. Plain,
// friendly, concrete words: animals, plants and foods, weather and landforms, everyday objects and instruments, and
// mild adjectives. Left out on purpose, so an id is easy to say aloud and carries nothing about a person:
//  - words that are also common given names (robin, rose, lily, daisy, ivy, holly, hazel, olive, ruby, amber, jade,
//    pearl, crystal, coral, willow, aspen, sage, basil, poppy, river, brook, meadow, forest, storm, sunny, misty,
//    dusty, sandy, rusty, ginger, pepper, honey, indigo, violet, scarlet, raven, wren, reed, glen, dale, cliff, fern);
//  - homophones and words read two ways (bear, hare, deer, whale, pear, berry, pea, rain, sail, bell, lynx, horse,
//    moose, llama, toucan, cereal, flour, lead, wind, bow, tear, dove, row) and spellings that differ by country
//    (gray, cozy, woolly, harbor, donut, yogurt);
//  - anything rude, slangy or an insult (donkey, turkey, chicken, weasel, pig, rat, snake, worm, shrimp, hippo,
//    beaver, melon, cherry, banana, slug, dodo).
// users/id.test.ts checks the shape, the count, the order and that none of the left-out words is here. The list is
// frozen: a word removed later would not break an id already made (ids are checked by shape only).
export const USER_ID_WORDS: readonly string[] = [
  "acorn", "almond", "alpaca", "anchor", "apple", "apron", "atlas", "badger", "bagel", "balloon", "bamboo", "banjo",
  "barn", "basket", "bay", "beach", "bean", "beetle", "bench", "bicycle", "birch", "biscuit", "bison", "blanket",
  "blue", "bobcat", "bold", "boot", "boulder", "brave", "bread", "breeze", "breezy", "bridge", "bright", "bubbly",
  "bucket", "butter", "button", "cabin", "cactus", "calm", "camel", "candle", "canoe", "canyon", "carrot", "castle",
  "cedar", "cello", "chair", "cheery", "cheese", "chirpy", "clam", "clever", "cloud", "clover", "cobalt", "comet",
  "comfy", "compass", "cookie", "cool", "copper", "corn", "cosmic", "cove", "coyote", "crab", "crane", "crater",
  "crayon", "creek", "cricket", "crisp", "curly", "dandy", "dapper", "delta", "desert", "dolphin", "domino", "drum",
  "duck", "dune", "eager", "eagle", "early", "elk", "elm", "emu", "envelope", "eraser", "falcon", "fancy", "ferret",
  "finch", "fluffy", "flute", "fox", "fresh", "frog", "frost", "frosty", "fuzzy", "galaxy", "garden", "gecko",
  "gentle", "gerbil", "geyser", "giant", "glacier", "globe", "glossy", "goat", "golden", "goose", "gopher", "grand",
  "granite", "grape", "green", "guitar", "hammer", "hamster", "handy", "happy", "harp", "hat", "hearty", "heron",
  "hill", "humble", "ibex", "igloo", "island", "jacket", "jaguar", "jolly", "kayak", "keen", "kelp", "kettle", "kind",
  "kite", "kitten", "kiwi", "koala", "ladder", "ladle", "lagoon", "lake", "lamb", "lamp", "lantern", "lemon", "lemur",
  "lilac", "lime", "lively", "lizard", "lobster", "lotus", "lucky", "lunar", "magnet", "magpie", "mango", "map",
  "maple", "marble", "marmot", "marsh", "mellow", "merry", "mesa", "mild", "mink", "mint", "mirror", "mitten", "moon",
  "moss", "moth", "mouse", "muffin", "narwhal", "nebula", "needle", "newt", "nifty", "nimble", "noble", "noodle",
  "notebook", "oak", "oat", "oboe", "okapi", "onion", "orange", "orbit", "orca", "orchard", "ostrich", "otter", "owl",
  "oyster", "palm", "panda", "parcel", "parrot", "pasta", "peach", "pebble", "pecan", "pelican", "pencil", "penguin",
  "peppy", "perky", "piano", "pickle", "pigeon", "pillow", "pine", "planet", "plucky", "plum", "polar", "polite",
  "pond", "pony", "potato", "prairie", "pretzel", "prism", "puddle", "puffin", "pumpkin", "puppy", "purple", "puzzle",
  "quail", "quartz", "quick", "quiet", "quilt", "rabbit", "radish", "rake", "rapid", "ribbon", "rice", "ridge",
  "rocket", "ruler", "rustic", "salad", "salmon", "scarf", "scooter", "seal", "sheep", "shelf", "shiny", "shovel",
  "silver", "sleepy", "sloth", "smooth", "snail", "snow", "snug", "sock", "solar", "soup", "sparkly", "sparrow",
  "speckled", "spoon", "spotted", "spry", "squid", "stamp", "star", "steady", "stork", "striped", "sturdy", "summit",
  "sunlit", "swan", "sweater", "swift", "table", "taco", "tapir", "teal", "teapot", "tent", "thimble", "thistle",
  "thunder", "tidy", "tiger", "tiny", "toad", "toast", "tomato", "tower", "tractor", "train", "trout", "trumpet",
  "tuba", "tulip", "tundra", "tunnel", "turnip", "turtle", "valley", "velvet", "violin", "waffle", "wagon", "walnut",
  "walrus", "warm", "wavy", "wheat", "whistle", "window", "witty", "wolf", "wombat", "yak", "yellow", "zebra",
  "zesty", "zipper", "zippy",
];
