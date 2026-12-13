allow:
  # Design spec uses explicit hex palette instead of CSS variables.
  # Colors are intentional project decisions from the design specification.
  - raw-color: "#202e45"   # body text
  - raw-color: "#f4f6fa"   # page background
  - raw-color: "#4c6078"   # header link
  - raw-color: "#dce2eb"   # border
  - raw-color: "#5587de"   # focus outline
  - raw-color: "#345e9d"   # accent (count / small)
  - raw-color: "#48586d"   # muted body text
  - raw-color: "#eff3f8"   # code block background
  - raw-color: "#d6deea"   # table border
  - raw-color: "#f2f5fa"   # table header background
  - raw-color: "#627184"   # month label text
  - raw-color: "#ebedf0"   # heatmap level-0 (empty cell)
  - raw-color: "#9be9a8"   # heatmap level-1
  - raw-color: "#40c463"   # heatmap level-2
  - raw-color: "#30a14e"   # heatmap level-3
  - raw-color: "#216e39"   # heatmap level-4
  - raw-color: "#2557b5"   # heatmap selected border
  # Spacing and type values come directly from the design spec.
  - off-scale: "36px"      # main top padding
  - off-scale: "72px"      # main bottom padding
  - off-scale: "18px"      # article border-radius
  - off-scale: "22px"      # h2 font-size
  - off-scale: "19px"      # article h3 font-size
  - off-scale: "11px"      # heatmap cell size / month label font
  - off-scale: "14px"      # grid-auto-columns (cell + gap)
  # Tight letter-spacing is an intentional CJK heading style.
  - extreme-tracking: "-.055em"
  - extreme-tracking: "-.04em"
