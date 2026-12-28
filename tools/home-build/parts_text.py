# ---- wording fixes ----
# reviews: 220+ on Google (owner confirmed)
n180 = s.count('180')
s = s.replace('180 verified reviews', '220+ verified reviews').replace('180 Google Reviews', '220+ Google Reviews').replace('Google Rating · 180 Reviews', 'Google Rating · 220+ Reviews')
s = re.sub(r'("reviewCount"\s*:\s*)"?180"?', r'\g<1>"220"', s)
s = re.sub(r'("ratingCount"\s*:\s*)"?180"?', r'\g<1>"220"', s)

# no unprovable "number one / best / fastest-growing" claims
rep("Manchester's #1 DVSA-approved driving school.", "A DVSA-approved driving school in Manchester.")
rep("'Manchester\\'s best driving school…'", "'A free app with every lesson…'")
rep("Join Manchester's Fastest-Growing Instructor Team", "Join the DriveSQ Instructor Team")

# the old hero background hook: the new hero has no .hero element
rep("window.addEventListener('load', () => document.querySelector('.hero').classList.add('loaded'));", "window.addEventListener('load', () => { var h = document.querySelector('.hero'); if (h) h.classList.add('loaded'); });")
s = s.replace(" · DVSA-approved · Manchester's #1", " · DVSA-approved")
print("#1 claims left:", [s[m.start()-40:m.end()+10] for m in __import__('re').finditer(r"#1\b", s) if 'Manchester' in s[m.start()-60:m.end()]][:5])
# the 3D hero car is gone, so its model code (and the three.js download it triggered) goes too
assert '[data-dsqx-car]' in s and 'data-dsqx-car=' not in s and 'data-dsqx-car>' not in s
_a = s.index('<script id="dsqx-car3d">'); _b = s.index('</script>', _a) + len('</script>')
s = s[:_a] + s[_b:]
