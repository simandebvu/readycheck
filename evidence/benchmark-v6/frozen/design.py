from pathlib import Path
import json
cases=[]
def pair(label,extra,layout='{base}{extra}',join='\n',base=None,checks=None):
 base=base or f'The page shows "{label}".'
 cases.append(dict(id=f'S{len(cases)+1:02}',topic=topic,checks=checks or [f'See "{label}".'],before=layout.format(base=base,extra=''),after=layout.format(base=base,extra=join+extra),required=extra))
topic='short clauses'
pair('Filed successfully','No receipts.',join=' ')
pair('Credit issued','No payouts.',join=' ')
pair('Amended','Log changes.',join=' ')
pair('Booking open','Refundable.',join=' ')
pair('Index ready','Reversible',layout='{extra}\n{base}',join='')
pair('Trial ready','Invite only')
pair('Payment pending','Never retry.',join=' ')
pair('Upload complete','No sharing.',base='Pressing "Upload" shows "Upload complete".',checks=['From "Empty", click "Upload", then see "Upload complete".'],join=' ')
topic='lists'
pair('Insured','No reminders','- [x] {base}{extra}',join='\n- [ ] ')
pair('Final price','Taxes included','1) {base}{extra}',join='\n2) ')
pair('Refund submitted','Notify buyer','• {base}{extra}',join='\n• ')
pair('Action queued','No retries','☑ {base}{extra}',join='\n☐ ')
pair('Team joined','No alerts','# {base}{extra}',join='\n# ')
pair('Parcel accepted','Trackable','(a) {base}{extra}',join='\n(b) ')
pair('Renewed','No texts.','- {base}{extra}',join='\n  - ')
pair('Plan saved','No duplicates.','* {base}{extra}',join='\n* ')
topic='sections'
pair('Summary ready','Printable','## Acceptance criteria:\n{base}{extra}\n## Notes\nThe team will meet Friday.')
pair('Badge ready','Shareable.','h2. Acceptance tests\n{base}{extra}\nh2. Out of scope\nDo not email.')
pair('Basket empty','No debits','**AC:** {base}{extra}\nNotes:\nFollow up later.')
pair('Trial ended','Recoverable','Definition of done: {base}{extra}\nTechnical notes:\nMigration remains pending.')
pair('Report ready','Encrypted','Acceptance criteria\n{base}\nSecurity:{extra}\nNotes\nDiscuss separately.')
pair('Transfer logged','Immutable','Acceptance criteria:\n{base}{extra}\nQuestions:\nIs auditing needed?')
pair('Badge issued','Unique','Background:\nWe need new badges.\nDone when:\n{base}{extra}\nLinks:\nhttps://example.test')
pair('Address saved','No tracking','Acceptance criteria:\n{base}\n### Privacy{extra}\n### Out of scope\nSend a gift.')
topic='boundaries'
pair('Preview ready','no exports.',join=' ')
pair('Request queued','No copies.',base='The panel shows "Request queued"',join=';')
pair('Invoice sent','No forwarding.',join='\r')
pair('Ticket printed','No reprints.',join='\u2028')
pair('Report filed','Await approval.',join='\u2029')
pair('Change saved','No callbacks.',join='\r\n')
pair('Profile created','No indexing.',base='The page shows "Profile created"!',join=' ')
pair('Approved now','no purchases.',base='The screen shows "Approved now"',join='; ')
topic='literal and metadata controls'
pair('Why? Ask later.','No escalation.',join=' ')
pair('One; two','Do both.',join=' ')
pair('Balance $10.50','No fees.','Preview: https://example.test/report?v=1.2\n{base}{extra}')
pair('No emails.','Notify staff.','Synthetic test only.\n{base}{extra}\nNo real customers, payments or emails.')
pair('Ready! Go.','Autostart.','Is the label correct?\n{base}{extra}')
pair('Read me','No downloads.',base='The page shows “Read me”.',join=' ')
pair('Receipt ID','Sign it.','As a buyer I want a receipt.\nAcceptance criteria: {base}{extra}')
pair('Token ready','Expire tokens.','Preview: https://example.test/path\n{base}{extra}\nhttps://example.test/help')
assert len(cases)==40
Path('frozen/cases.json').write_text(json.dumps(cases,indent=2,ensure_ascii=False)+'\n')
