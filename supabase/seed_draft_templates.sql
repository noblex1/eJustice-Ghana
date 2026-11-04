-- Seed Data for eJustice Draft Templates
-- Professional legal document templates for Ghana courts

-- Pleading Templates
INSERT INTO document_templates (name, category, description, content, variables, court_type, is_official, is_public) VALUES
(
  'Statement of Claim (High Court)',
  'pleading',
  'Standard statement of claim template for High Court civil proceedings in Ghana',
  E'IN THE HIGH COURT OF JUSTICE\n{{court_location}}\n\nSUIT NO: {{suit_number}}\n\nBETWEEN:\n\n{{plaintiff_name}} ........................................................ PLAINTIFF\n\nAND\n\n{{defendant_name}} ........................................................ DEFENDANT\n\n\nSTATEMENT OF CLAIM\n\n1. The Plaintiff is {{plaintiff_description}}.\n\n2. The Defendant is {{defendant_description}}.\n\n3. {{claim_paragraph_1}}\n\n4. {{claim_paragraph_2}}\n\n5. {{claim_paragraph_3}}\n\n6. The Plaintiff has therefore suffered loss and damage.\n\nWHEREFORE the Plaintiff claims against the Defendant as follows:\n\n(a) {{relief_1}}\n\n(b) {{relief_2}}\n\n(c) {{relief_3}}\n\n(d) Costs\n\n(e) Any other relief(s) this Honourable Court may deem fit.\n\n\nDated this {{date}} day of {{month}}, {{year}}.\n\n\n{{lawyer_name}}\n{{lawyer_address}}\nCounsel for the Plaintiff',
  '[
    {"name": "court_location", "label": "Court Location", "type": "select", "required": true, "options": ["ACCRA", "KUMASI", "CAPE COAST", "TAMALE", "TAKORADI", "KOFORIDUA", "HO", "SUNYANI", "WA", "BOLGATANGA"]},
    {"name": "suit_number", "label": "Suit Number", "type": "text", "required": false, "placeholder": "HC/XXX/2026"},
    {"name": "plaintiff_name", "label": "Plaintiff Name", "type": "text", "required": true},
    {"name": "defendant_name", "label": "Defendant Name", "type": "text", "required": true},
    {"name": "plaintiff_description", "label": "Plaintiff Description", "type": "textarea", "required": true, "placeholder": "a limited liability company duly incorporated under the laws of Ghana"},
    {"name": "defendant_description", "label": "Defendant Description", "type": "textarea", "required": true},
    {"name": "claim_paragraph_1", "label": "Claim Paragraph 1", "type": "textarea", "required": true},
    {"name": "claim_paragraph_2", "label": "Claim Paragraph 2", "type": "textarea", "required": true},
    {"name": "claim_paragraph_3", "label": "Claim Paragraph 3", "type": "textarea", "required": true},
    {"name": "relief_1", "label": "Relief 1", "type": "text", "required": true},
    {"name": "relief_2", "label": "Relief 2", "type": "text", "required": true},
    {"name": "relief_3", "label": "Relief 3", "type": "text", "required": true},
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "lawyer_name", "label": "Lawyer Name", "type": "text", "required": true},
    {"name": "lawyer_address", "label": "Lawyer Address", "type": "textarea", "required": true}
  ]'::jsonb,
  'High Court',
  true,
  true
),
(
  'Notice of Motion (General)',
  'motion',
  'General notice of motion template for interlocutory applications',
  E'IN THE {{court_level}}\n{{court_location}}\n\nSUIT NO: {{suit_number}}\n\nBETWEEN:\n\n{{applicant_name}} ........................................................ {{applicant_title}}\n\nAND\n\n{{respondent_name}} ........................................................ {{respondent_title}}\n\n\nNOTICE OF MOTION\n\nTAKE NOTICE that this Honourable Court shall be moved on the {{hearing_date}} day of {{hearing_month}}, {{hearing_year}} or soon thereafter as Counsel may be heard for an Order in the following terms:\n\n1. {{order_1}}\n\n2. {{order_2}}\n\n3. {{order_3}}\n\n4. Costs\n\n5. Any other Order(s) this Honourable Court may deem fit.\n\nAND FURTHER TAKE NOTICE that the grounds upon which the application is made are:\n\n(a) {{ground_1}}\n\n(b) {{ground_2}}\n\n(c) {{ground_3}}\n\n(d) The interest of justice.\n\n\nDated this {{date}} day of {{month}}, {{year}}.\n\n\n{{lawyer_name}}\n{{lawyer_address}}\nCounsel for the {{applicant_title}}',
  '[
    {"name": "court_level", "label": "Court Level", "type": "select", "required": true, "options": ["HIGH COURT OF JUSTICE", "COURT OF APPEAL", "SUPREME COURT"]},
    {"name": "court_location", "label": "Court Location", "type": "text", "required": true},
    {"name": "suit_number", "label": "Suit Number", "type": "text", "required": true},
    {"name": "applicant_name", "label": "Applicant Name", "type": "text", "required": true},
    {"name": "applicant_title", "label": "Applicant Title", "type": "select", "required": true, "options": ["PLAINTIFF/APPLICANT", "DEFENDANT/APPLICANT", "APPLICANT"]},
    {"name": "respondent_name", "label": "Respondent Name", "type": "text", "required": true},
    {"name": "respondent_title", "label": "Respondent Title", "type": "select", "required": true, "options": ["PLAINTIFF/RESPONDENT", "DEFENDANT/RESPONDENT", "RESPONDENT"]},
    {"name": "hearing_date", "label": "Hearing Date", "type": "number", "required": false},
    {"name": "hearing_month", "label": "Hearing Month", "type": "text", "required": false},
    {"name": "hearing_year", "label": "Hearing Year", "type": "number", "required": false},
    {"name": "order_1", "label": "Order 1", "type": "textarea", "required": true},
    {"name": "order_2", "label": "Order 2", "type": "textarea", "required": true},
    {"name": "order_3", "label": "Order 3", "type": "textarea", "required": false},
    {"name": "ground_1", "label": "Ground 1", "type": "textarea", "required": true},
    {"name": "ground_2", "label": "Ground 2", "type": "textarea", "required": true},
    {"name": "ground_3", "label": "Ground 3", "type": "textarea", "required": false},
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "lawyer_name", "label": "Lawyer Name", "type": "text", "required": true},
    {"name": "lawyer_address", "label": "Lawyer Address", "type": "textarea", "required": true}
  ]'::jsonb,
  NULL,
  true,
  true
),
(
  'Affidavit in Support',
  'affidavit',
  'Standard affidavit template for supporting applications',
  E'IN THE {{court_level}}\n{{court_location}}\n\nSUIT NO: {{suit_number}}\n\nBETWEEN:\n\n{{party_name_1}} ........................................................ {{party_title_1}}\n\nAND\n\n{{party_name_2}} ........................................................ {{party_title_2}}\n\n\nAFFIDAVIT IN SUPPORT\n\nI, {{deponent_name}}, of {{deponent_address}}, {{deponent_occupation}}, do swear and state as follows:\n\n1. I am the {{deponent_role}} in this action and I am duly authorised to swear to this affidavit.\n\n2. {{paragraph_1}}\n\n3. {{paragraph_2}}\n\n4. {{paragraph_3}}\n\n5. {{paragraph_4}}\n\n6. {{paragraph_5}}\n\n7. I know as a fact that the averments in the accompanying {{document_name}} are true and correct.\n\n8. The contents of this Affidavit are within my knowledge save where otherwise stated and they are true.\n\n\nSWORN at {{sworn_location}}\nthis {{date}} day of {{month}},\n{{year}}\n\nBy the said Deponent\n\n\n................................................\n{{deponent_name}}\nDEPONENT\n\n\nBefore me,\n\n\n................................................\nCOMMISSIONER FOR OATHS',
  '[
    {"name": "court_level", "label": "Court Level", "type": "text", "required": true},
    {"name": "court_location", "label": "Court Location", "type": "text", "required": true},
    {"name": "suit_number", "label": "Suit Number", "type": "text", "required": true},
    {"name": "party_name_1", "label": "Party 1 Name", "type": "text", "required": true},
    {"name": "party_title_1", "label": "Party 1 Title", "type": "text", "required": true},
    {"name": "party_name_2", "label": "Party 2 Name", "type": "text", "required": true},
    {"name": "party_title_2", "label": "Party 2 Title", "type": "text", "required": true},
    {"name": "deponent_name", "label": "Deponent Name", "type": "text", "required": true},
    {"name": "deponent_address", "label": "Deponent Address", "type": "text", "required": true},
    {"name": "deponent_occupation", "label": "Deponent Occupation", "type": "text", "required": true},
    {"name": "deponent_role", "label": "Deponent Role", "type": "text", "required": true, "placeholder": "Plaintiff/Defendant/Managing Director"},
    {"name": "paragraph_1", "label": "Paragraph 1", "type": "textarea", "required": true},
    {"name": "paragraph_2", "label": "Paragraph 2", "type": "textarea", "required": true},
    {"name": "paragraph_3", "label": "Paragraph 3", "type": "textarea", "required": true},
    {"name": "paragraph_4", "label": "Paragraph 4", "type": "textarea", "required": false},
    {"name": "paragraph_5", "label": "Paragraph 5", "type": "textarea", "required": false},
    {"name": "document_name", "label": "Supporting Document Name", "type": "text", "required": true, "placeholder": "Notice of Motion/Statement of Claim"},
    {"name": "sworn_location", "label": "Location Sworn", "type": "text", "required": true},
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true}
  ]'::jsonb,
  NULL,
  true,
  true
);

-- Contract Templates
INSERT INTO document_templates (name, category, description, content, variables, court_type, is_official, is_public) VALUES
(
  'Sale of Land Agreement',
  'contract',
  'Standard agreement for sale of land in Ghana',
  E'AGREEMENT FOR SALE OF LAND\n\nTHIS AGREEMENT is made this {{date}} day of {{month}}, {{year}}\n\nBETWEEN:\n\n{{vendor_name}} of {{vendor_address}} (hereinafter called "the Vendor") of the one part\n\nAND\n\n{{purchaser_name}} of {{purchaser_address}} (hereinafter called "the Purchaser") of the other part\n\nWHEREAS:\n\nA. The Vendor is the absolute owner of ALL THAT piece or parcel of land situate, lying and being at {{property_location}} and more particularly described in {{title_document}} (hereinafter referred to as "the Property").\n\nB. The Vendor has agreed to sell and the Purchaser has agreed to purchase the Property upon the terms and conditions hereinafter contained.\n\nNOW THIS AGREEMENT WITNESSETH as follows:\n\n1. SALE AND PURCHASE\nThe Vendor shall sell and the Purchaser shall purchase the Property for the sum of {{purchase_price}} ({{purchase_price_words}}).\n\n2. DEPOSIT\nThe Purchaser shall pay to the Vendor a deposit of {{deposit_amount}} ({{deposit_amount_words}}) being {{deposit_percentage}}% of the purchase price upon execution of this Agreement.\n\n3. BALANCE OF PURCHASE PRICE\nThe balance of the purchase price shall be paid on or before {{completion_date}}.\n\n4. VACANT POSSESSION\nThe Vendor shall give vacant possession of the Property to the Purchaser on the date of completion.\n\n5. TITLE DOCUMENTS\nThe Vendor shall deliver to the Purchaser all title documents relating to the Property within {{document_delivery_days}} days of completion.\n\n6. COSTS\nEach party shall bear their own legal costs in connection with this transaction.\n\n7. GOVERNING LAW\nThis Agreement shall be governed by the laws of Ghana.\n\nIN WITNESS WHEREOF the parties have executed this Agreement on the day and year first above written.\n\n\nSIGNED by the said\n{{vendor_name}}                          ........................................\n                                        VENDOR\n\nIn the presence of:\n\nWitness Name: ....................\nAddress: ....................\nSignature: ....................\n\n\nSIGNED by the said\n{{purchaser_name}}                      ........................................\n                                        PURCHASER\n\nIn the presence of:\n\nWitness Name: ....................\nAddress: ....................\nSignature: ....................\n',
  '[
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "vendor_name", "label": "Vendor Name", "type": "text", "required": true},
    {"name": "vendor_address", "label": "Vendor Address", "type": "textarea", "required": true},
    {"name": "purchaser_name", "label": "Purchaser Name", "type": "text", "required": true},
    {"name": "purchaser_address", "label": "Purchaser Address", "type": "textarea", "required": true},
    {"name": "property_location", "label": "Property Location", "type": "textarea", "required": true},
    {"name": "title_document", "label": "Title Document Reference", "type": "text", "required": true},
    {"name": "purchase_price", "label": "Purchase Price (GH₵)", "type": "text", "required": true},
    {"name": "purchase_price_words", "label": "Purchase Price in Words", "type": "text", "required": true},
    {"name": "deposit_amount", "label": "Deposit Amount (GH₵)", "type": "text", "required": true},
    {"name": "deposit_amount_words", "label": "Deposit Amount in Words", "type": "text", "required": true},
    {"name": "deposit_percentage", "label": "Deposit Percentage", "type": "number", "required": true},
    {"name": "completion_date", "label": "Completion Date", "type": "text", "required": true},
    {"name": "document_delivery_days", "label": "Document Delivery Period (days)", "type": "number", "required": true}
  ]'::jsonb,
  NULL,
  false,
  true
),
(
  'Employment Contract',
  'contract',
  'Standard employment agreement template',
  E'EMPLOYMENT AGREEMENT\n\nTHIS AGREEMENT is made this {{date}} day of {{month}}, {{year}}\n\nBETWEEN:\n\n{{employer_name}} of {{employer_address}} (hereinafter called "the Employer")\n\nAND\n\n{{employee_name}} of {{employee_address}} (hereinafter called "the Employee")\n\nWHEREAS the Employer desires to employ the Employee and the Employee has agreed to accept employment with the Employer upon the terms and conditions hereinafter set out.\n\nNOW IT IS AGREED as follows:\n\n1. POSITION\nThe Employer hereby employs the Employee as {{job_title}}.\n\n2. COMMENCEMENT\nEmployment shall commence on {{start_date}}.\n\n3. DUTIES\nThe Employee shall perform the following duties:\n{{job_duties}}\n\n4. SALARY\nThe Employer shall pay the Employee a gross salary of {{salary_amount}} per {{salary_period}}.\n\n5. WORKING HOURS\nThe normal working hours shall be {{working_hours}} hours per week.\n\n6. LEAVE\nThe Employee shall be entitled to {{annual_leave_days}} days annual leave per year.\n\n7. NOTICE PERIOD\nEither party may terminate this Agreement by giving {{notice_period}} notice in writing.\n\n8. PROBATION\nThe Employee shall be on probation for a period of {{probation_period}}.\n\n9. CONFIDENTIALITY\nThe Employee agrees to maintain confidentiality of all information related to the Employer''s business.\n\n10. GOVERNING LAW\nThis Agreement shall be governed by the Labour Act, 2003 (Act 651) and the laws of Ghana.\n\nIN WITNESS WHEREOF the parties have executed this Agreement.\n\n\nFor and on behalf of\n{{employer_name}}                       ........................................\n                                        EMPLOYER\n\n\n\n{{employee_name}}                       ........................................\n                                        EMPLOYEE',
  '[
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "employer_name", "label": "Employer Name", "type": "text", "required": true},
    {"name": "employer_address", "label": "Employer Address", "type": "textarea", "required": true},
    {"name": "employee_name", "label": "Employee Name", "type": "text", "required": true},
    {"name": "employee_address", "label": "Employee Address", "type": "textarea", "required": true},
    {"name": "job_title", "label": "Job Title", "type": "text", "required": true},
    {"name": "start_date", "label": "Start Date", "type": "text", "required": true},
    {"name": "job_duties", "label": "Job Duties", "type": "textarea", "required": true},
    {"name": "salary_amount", "label": "Salary Amount (GH₵)", "type": "text", "required": true},
    {"name": "salary_period", "label": "Salary Period", "type": "select", "required": true, "options": ["month", "week", "day"]},
    {"name": "working_hours", "label": "Working Hours per Week", "type": "number", "required": true},
    {"name": "annual_leave_days", "label": "Annual Leave Days", "type": "number", "required": true},
    {"name": "notice_period", "label": "Notice Period", "type": "text", "required": true},
    {"name": "probation_period", "label": "Probation Period", "type": "text", "required": true}
  ]'::jsonb,
  NULL,
  false,
  true
);

-- Letter Templates
INSERT INTO document_templates (name, category, description, content, variables, court_type, is_official, is_public) VALUES
(
  'Demand Letter (Debt Recovery)',
  'letter',
  'Formal demand letter for debt recovery',
  E'{{sender_name}}\n{{sender_address}}\n{{sender_phone}}\n{{sender_email}}\n\n{{date}} {{month}}, {{year}}\n\n{{recipient_name}}\n{{recipient_address}}\n\nDear {{recipient_salutation}},\n\nRE: DEMAND FOR PAYMENT OF {{debt_amount}}\n\nWe act for {{client_name}} in relation to the above matter.\n\nOur client informs us that you are indebted to them in the sum of {{debt_amount}} ({{debt_amount_words}}) arising from {{debt_description}}.\n\nDespite repeated demands, you have failed, refused and/or neglected to pay the said amount.\n\nWe hereby demand payment of the full amount of {{debt_amount}} within {{payment_deadline}} days from the date of this letter.\n\nPlease note that if you fail to make payment within the stipulated period, we have instructions to commence legal proceedings against you without further notice. In that event, you shall be liable for all legal costs on a solicitor-client basis in addition to the principal debt and interest.\n\nAll rights of our client are expressly reserved.\n\nYours faithfully,\n\n\n{{sender_name}}\n{{sender_title}}',
  '[
    {"name": "sender_name", "label": "Sender Name/Law Firm", "type": "text", "required": true},
    {"name": "sender_address", "label": "Sender Address", "type": "textarea", "required": true},
    {"name": "sender_phone", "label": "Sender Phone", "type": "text", "required": true},
    {"name": "sender_email", "label": "Sender Email", "type": "text", "required": true},
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "recipient_name", "label": "Recipient Name", "type": "text", "required": true},
    {"name": "recipient_address", "label": "Recipient Address", "type": "textarea", "required": true},
    {"name": "recipient_salutation", "label": "Recipient Salutation", "type": "select", "required": true, "options": ["Sir", "Madam", "Sir/Madam"]},
    {"name": "client_name", "label": "Client Name", "type": "text", "required": true},
    {"name": "debt_amount", "label": "Debt Amount (GH₵)", "type": "text", "required": true},
    {"name": "debt_amount_words", "label": "Debt Amount in Words", "type": "text", "required": true},
    {"name": "debt_description", "label": "Debt Description", "type": "textarea", "required": true},
    {"name": "payment_deadline", "label": "Payment Deadline (days)", "type": "number", "required": true},
    {"name": "sender_title", "label": "Sender Title", "type": "text", "required": true}
  ]'::jsonb,
  NULL,
  false,
  true
);

-- Appeal Templates
INSERT INTO document_templates (name, category, description, content, variables, court_type, is_official, is_public) VALUES
(
  'Notice of Appeal to Court of Appeal',
  'appeal',
  'Notice of appeal from High Court to Court of Appeal',
  E'IN THE COURT OF APPEAL\n{{court_location}}\n\nAPPEAL NO: ..................\n\nBETWEEN:\n\n{{appellant_name}} ........................................................ APPELLANT\n\nAND\n\n{{respondent_name}} ........................................................ RESPONDENT\n\n\nNOTICE OF APPEAL\n\nTAKE NOTICE that the {{appellant_title}} being dissatisfied with the decision of {{lower_court}} delivered on the {{judgment_date}} day of {{judgment_month}}, {{judgment_year}} in Suit No. {{suit_number}} intends to appeal to this Honourable Court on the following grounds:\n\n1. {{ground_1}}\n\n2. {{ground_2}}\n\n3. {{ground_3}}\n\n4. {{ground_4}}\n\n5. The learned trial Judge erred in law and on the facts.\n\nWHEREFORE the Appellant prays this Honourable Court for the following reliefs:\n\n(a) {{relief_1}}\n\n(b) {{relief_2}}\n\n(c) Costs\n\n(d) Any other relief(s) this Honourable Court may deem fit.\n\n\nDated this {{date}} day of {{month}}, {{year}}.\n\n\n{{lawyer_name}}\n{{lawyer_address}}\nCounsel for the Appellant',
  '[
    {"name": "court_location", "label": "Court of Appeal Location", "type": "select", "required": true, "options": ["ACCRA", "KUMASI", "CAPE COAST", "TAMALE"]},
    {"name": "appellant_name", "label": "Appellant Name", "type": "text", "required": true},
    {"name": "respondent_name", "label": "Respondent Name", "type": "text", "required": true},
    {"name": "appellant_title", "label": "Appellant Title", "type": "select", "required": true, "options": ["Plaintiff/Appellant", "Defendant/Appellant"]},
    {"name": "lower_court", "label": "Lower Court", "type": "text", "required": true, "placeholder": "the High Court, Accra"},
    {"name": "judgment_date", "label": "Judgment Date", "type": "number", "required": true},
    {"name": "judgment_month", "label": "Judgment Month", "type": "text", "required": true},
    {"name": "judgment_year", "label": "Judgment Year", "type": "number", "required": true},
    {"name": "suit_number", "label": "Lower Court Suit Number", "type": "text", "required": true},
    {"name": "ground_1", "label": "Ground of Appeal 1", "type": "textarea", "required": true},
    {"name": "ground_2", "label": "Ground of Appeal 2", "type": "textarea", "required": true},
    {"name": "ground_3", "label": "Ground of Appeal 3", "type": "textarea", "required": false},
    {"name": "ground_4", "label": "Ground of Appeal 4", "type": "textarea", "required": false},
    {"name": "relief_1", "label": "Relief 1", "type": "text", "required": true},
    {"name": "relief_2", "label": "Relief 2", "type": "text", "required": true},
    {"name": "date", "label": "Date", "type": "number", "required": true},
    {"name": "month", "label": "Month", "type": "text", "required": true},
    {"name": "year", "label": "Year", "type": "number", "required": true},
    {"name": "lawyer_name", "label": "Lawyer Name", "type": "text", "required": true},
    {"name": "lawyer_address", "label": "Lawyer Address", "type": "textarea", "required": true}
  ]'::jsonb,
  'Court of Appeal',
  true,
  true
);
