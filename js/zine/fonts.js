window.Collage = window.Collage || {};

(function (C) {
  /** Curated print-design web fonts for the zine text tool, grouped for the font picker. */
  C.TEXT_FONT_CATALOG = [
    {
      group: 'serif',
      options: [
        { id: 'playfair', label: 'Playfair Display', css: "'Playfair Display', Georgia, serif" },
        { id: 'cormorant', label: 'Cormorant Garamond', css: "'Cormorant Garamond', Georgia, serif" },
        { id: 'baskerville', label: 'Libre Baskerville', css: "'Libre Baskerville', Georgia, serif" },
      ],
    },
    {
      group: 'sans',
      options: [
        { id: 'helvetica', label: 'Helvetica', css: 'Helvetica, Arial, sans-serif' },
        { id: 'montserrat', label: 'Montserrat', css: "'Montserrat', Helvetica, sans-serif" },
        { id: 'bebas', label: 'Bebas Neue', css: "'Bebas Neue', Impact, sans-serif" },
      ],
    },
    {
      group: 'script',
      options: [
        { id: 'greatvibes', label: 'Great Vibes', css: "'Great Vibes', cursive" },
        { id: 'dancing', label: 'Dancing Script', css: "'Dancing Script', cursive" },
        { id: 'sacramento', label: 'Sacramento', css: "'Sacramento', cursive" },
        { id: 'parisienne', label: 'Parisienne', css: "'Parisienne', cursive" },
        { id: 'pinyon', label: 'Pinyon Script', css: "'Pinyon Script', cursive" },
      ],
    },
    {
      group: 'graffiti',
      options: [
        { id: 'permanentmarker', label: 'Permanent Marker', css: "'Permanent Marker', cursive" },
        { id: 'rocksalt', label: 'Rock Salt', css: "'Rock Salt', cursive" },
        { id: 'sprayscript', label: 'Rubik Spray Paint', css: "'Rubik Spray Paint', cursive" },
        { id: 'barrio', label: 'Barrio', css: "'Barrio', cursive" },
        { id: 'bungee', label: 'Bungee', css: "'Bungee', cursive" },
        { id: 'bangers', label: 'Bangers', css: "'Bangers', cursive" },
        { id: 'luckiestguy', label: 'Luckiest Guy', css: "'Luckiest Guy', cursive" },
        { id: 'specialelite', label: 'Special Elite', css: "'Special Elite', monospace" },
        { id: 'monoton', label: 'Monoton', css: "'Monoton', cursive" },
      ],
    },
  ];
})(window.Collage);
