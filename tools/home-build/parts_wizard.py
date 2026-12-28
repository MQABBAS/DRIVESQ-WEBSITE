# ---- booking wizard: the original seven-step wizard, unchanged (owner's choice), moved into the hero ----
a, b = section('book-60')
old_sec = s[a:b]
wa = old_sec.index('<div class="dsqx-wiz reveal" data-dsqx-wiz>')
nav_i = old_sec.index('<div class="dsqx-wiz__nav">', wa)
wb = old_sec.index('</div>', old_sec.index('js-next', nav_i)) + len('</div>')     # end of the nav row
we = old_sec.index('</div>', wb) + len('</div>')                                   # the wizard's own closing tag
WIZARD = old_sec[wa:we].replace('<div class="dsqx-wiz reveal" data-dsqx-wiz>', '<div class="dsqx-wiz" data-dsqx-wiz id="book-60">')
assert WIZARD.count('<div class="dsqx-wiz__step">') == 7
for fid in ['dq_trans0', 'dq_trans1', 'dq_trans2', 'dq_pc', 'dq_pcnote', 'dq_exp0', 'dq_exp3', 'dq_pkg0', 'dq_pkg8', 'dq_dates', 'dq_time0', 'dq_time2', 'dq_nerv',
            'dq_name', 'dq_tel', 'dq_email', 'dq_addr', 'dq_notes', 'dq_err', 'dq_status', 'dq_sum', 'dq_send']:
    assert WIZARD.count('id="%s"' % fid) == 1, fid
assert WIZARD.count('<div') == WIZARD.count('</div>'), (WIZARD.count('<div'), WIZARD.count('</div>'))
APP_SHOW = '<div id="dsqAppShow"></div>'
assert APP_SHOW in old_sec
s = s[:a] + s[b:]      # the old booking section goes; the wizard itself now lives in the hero
assert '[WEB] Book in 60 seconds (homepage)' in s
