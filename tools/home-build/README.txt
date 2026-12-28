Rebuilds the homepage. The source is the old homepage: save it here first with
  git show 29e96374c0:index.html > tools/home-build/index.before.html
then run, from the repo root:
  python3 tools/home-build/build_home.py
