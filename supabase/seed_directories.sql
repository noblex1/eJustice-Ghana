-- Seed data for professional directories
-- Sample lawyers, judges, and law firms

-- Insert Law Firms
insert into public.law_firms (name, email, phone, address, region, country, practice_areas, founding_year, partner_count, associate_count, description, is_verified, status) values
('Bentsi-Enchill, Letsa & Ankomah', 'info@belghana.com', '+233302773597', 'No. 3 Nmai Djorn Street, East Legon', 'Greater Accra', 'Ghana', ARRAY['Corporate Law','Commercial Litigation','Banking & Finance','Energy & Natural Resources'], 1968, 12, 25, 'Leading commercial law firm in Ghana with expertise in corporate, banking, and energy sectors.', true, 'active'),
('Akufo-Addo, Prempeh & Co.', 'info@aapco.com', '+233302773500', 'Samora Machel Road, Asylum Down', 'Greater Accra', 'Ghana', ARRAY['Corporate Law','Litigation','Real Estate','Tax Law'], 1979, 8, 18, 'Full-service law firm with strong litigation and corporate practice.', true, 'active'),
('Kimathi & Partners', 'info@kimathilaw.com', '+233302774455', 'Castle Road, Ambassadorial Enclave', 'Greater Accra', 'Ghana', ARRAY['Oil & Gas','Mining Law','Corporate Law','Employment Law'], 1995, 6, 14, 'Specialized in energy, mining, and corporate advisory services.', true, 'active'),
('Sam Okudzeto & Associates', 'info@okudzeto.com', '+233302665544', 'Ring Road Central', 'Greater Accra', 'Ghana', ARRAY['Human Rights','Constitutional Law','Criminal Defense'], 1992, 4, 10, 'Prominent firm known for human rights and constitutional litigation.', true, 'active'),
('Reindorf Chambers', 'chambers@reindorf.com', '+233322027700', 'Harper Road', 'Greater Accra', 'Ghana', ARRAY['Family Law','Probate','Land Law','Litigation'], 1985, 5, 12, 'Well-established practice in family law, probate, and land matters.', true, 'active'),
('Kulendi, Attafuah & Associates', 'info@kulendilegal.com', '+233302501234', 'Airport City', 'Greater Accra', 'Ghana', ARRAY['Intellectual Property','Technology Law','Media Law'], 2005, 3, 8, 'Modern firm focusing on IP, technology, and media law.', true, 'active'),
('Afrifa & Associates - London', 'info@afrifalaw.co.uk', '+442071234567', '25 Old Broad Street, London EC2N 1HN', null, 'United Kingdom', ARRAY['International Trade','Immigration','Commercial Law'], 2010, 2, 5, 'Ghanaian-owned firm in London serving diaspora and international clients.', true, 'active'),
('Asante Legal Consultants - Dubai', 'info@asantelegal.ae', '+971505551234', 'DIFC, Dubai', null, 'United Arab Emirates', ARRAY['Corporate Law','Real Estate','International Trade'], 2015, 2, 4, 'Ghanaian lawyers serving West African clients in the UAE.', true, 'active');

-- Insert Lawyers (Sample from various regions)
insert into public.lawyers (full_name, ghana_bar_number, email, phone, chambers_name, chambers_address, practice_areas, year_called, status, region, district, bio, is_verified, is_international, country, firm_id) values
-- Greater Accra Lawyers
('Akoto Ampaw', 'GBA001', 'akoto.ampaw@aapco.com', '+233244123456', 'Akufo-Addo, Prempeh & Co.', 'Samora Machel Road', ARRAY['Constitutional Law','Human Rights','Litigation'], 1975, 'active', 'Greater Accra', 'Accra Metropolis', 'Senior Partner specializing in constitutional and human rights law', true, false, 'Ghana', (select id from public.law_firms where name = 'Akufo-Addo, Prempeh & Co.')),
('Ace Ankomah', 'GBA002', 'ace@citifmonline.com', '+233244234567', 'Bentsi-Enchill, Letsa & Ankomah', 'Nmai Djorn Street', ARRAY['Corporate Law','Commercial Litigation'], 1990, 'active', 'Greater Accra', 'Accra Metropolis', 'Managing Partner with extensive corporate and litigation experience', true, false, 'Ghana', (select id from public.law_firms where name = 'Bentsi-Enchill, Letsa & Ankomah')),
('Marietta Brew Appiah-Oppong', 'GBA003', 'marietta@attorneygeneral.gov.gh', '+233302665000', 'Attorney General''s Chambers', 'High Street', ARRAY['Public Law','Constitutional Law','Administrative Law'], 1985, 'active', 'Greater Accra', 'Accra Metropolis', 'Former Attorney-General, expert in public and constitutional law', true, false, 'Ghana', null),
('Thaddeus Sory', 'GBA004', 'tsory@soryatlaw.com', '+233244345678', 'Sory@Law', 'Roman Ridge', ARRAY['Criminal Law','Litigation','Human Rights'], 1988, 'active', 'Greater Accra', 'Accra Metropolis', 'Renowned criminal defense attorney and human rights advocate', true, false, 'Ghana', null),
('Nana Asante Bediatuo', 'GBA005', 'nab@bediatuo.com', '+233302998877', 'Bediatuo Chambers', 'Airport Residential', ARRAY['Corporate Law','Banking & Finance','Investment Law'], 1992, 'active', 'Greater Accra', 'Accra Metropolis', 'Corporate lawyer specializing in banking and finance', true, false, 'Ghana', null),

-- Ashanti Region Lawyers
('Kwame Gyan', 'GBA010', 'kgyan@gyanlegal.com', '+233322012345', 'Gyan & Associates', 'Asafo, Kumasi', ARRAY['Land Law','Commercial Law','Litigation'], 1995, 'active', 'Ashanti', 'Kumasi Metropolitan', 'Senior lawyer with 28 years experience in land and commercial matters', true, false, 'Ghana', null),
('Ama Yeboah-Afari', 'GBA011', 'ayeboah@kumasisolicitors.com', '+233244556789', 'Kumasi Solicitors', 'Adum, Kumasi', ARRAY['Family Law','Probate','Land Law'], 2000, 'active', 'Ashanti', 'Kumasi Metropolitan', 'Family law specialist and mediator', true, false, 'Ghana', null),

-- Western Region Lawyers
('Kofi Mensah', 'GBA015', 'kmensah@westcoastlaw.com', '+233312020345', 'West Coast Legal Services', 'Takoradi Market Circle', ARRAY['Mining Law','Environmental Law','Oil & Gas'], 1998, 'active', 'Western', 'Sekondi-Takoradi', 'Expert in natural resources law serving the petroleum sector', true, false, 'Ghana', null),

-- Eastern Region Lawyers
('Adjoa Boateng', 'GBA020', 'aboateng@easternchambers.com', '+233342025678', 'Eastern Chambers', 'Koforidua Main Street', ARRAY['Criminal Law','Civil Litigation','Land Law'], 2005, 'active', 'Eastern', 'New Juaben Municipal', 'Criminal defense and civil litigation attorney', true, false, 'Ghana', null),

-- Northern Region Lawyers
('Haruna Ibrahim', 'GBA025', 'hibrahim@northernlegal.com', '+233372028901', 'Northern Legal Consultants', 'Tamale Central', ARRAY['Civil Litigation','Land Law','Family Law'], 2003, 'active', 'Northern', 'Tamale Metropolitan', 'Advocate for northern Ghana with expertise in civil matters', true, false, 'Ghana', null),

-- International Lawyers (Ghanaians abroad)
('Kwabena Afrifa', 'GBA100', 'k.afrifa@afrifalaw.co.uk', '+442071234567', 'Afrifa & Associates', '25 Old Broad Street, London', ARRAY['International Trade','Immigration','Commercial Law'], 2000, 'active', 'Greater Accra', null, 'Ghanaian lawyer practicing in London, UK', true, true, 'United Kingdom', (select id from public.law_firms where name = 'Afrifa & Associates - London')),
('Nana Asante', 'GBA101', 'n.asante@asantelegal.ae', '+971505551234', 'Asante Legal Consultants', 'DIFC, Dubai', ARRAY['Corporate Law','Real Estate','International Trade'], 2005, 'active', 'Greater Accra', null, 'Ghanaian corporate lawyer based in Dubai', true, true, 'United Arab Emirates', (select id from public.law_firms where name = 'Asante Legal Consultants - Dubai')),
('Abena Osei', 'GBA102', 'a.osei@nylaw.com', '+12125551234', 'Ghana Desk, New York', 'Manhattan, New York', ARRAY['Corporate Law','M&A','International Finance'], 2008, 'active', 'Greater Accra', null, 'Corporate lawyer at major US firm, Ghana practice group', true, true, 'United States', null);

-- Insert Judges
insert into public.judges (full_name, title, court_id, court_type, region, status, appointment_date, bio, specializations) values
-- Supreme Court Justices
('Gertrude Torkornoo', 'Chief Justice', (select id from public.courts where name like '%Supreme Court%' and region = 'Greater Accra' limit 1), 'Supreme Court', 'Greater Accra', 'active', '2023-06-30', 'Chief Justice of Ghana, appointed June 2023. Extensive experience in commercial and constitutional law.', ARRAY['Constitutional Law','Commercial Law','Corporate Law']),
('Jones Dotse', 'Justice of the Supreme Court', (select id from public.courts where name like '%Supreme Court%' and region = 'Greater Accra' limit 1), 'Supreme Court', 'Greater Accra', 'active', '2012-10-15', 'Senior Justice of the Supreme Court with expertise in constitutional and election law.', ARRAY['Constitutional Law','Election Law','Administrative Law']),
('Avril Lovelace-Johnson', 'Justice of the Supreme Court', (select id from public.courts where name like '%Supreme Court%' and region = 'Greater Accra' limit 1), 'Supreme Court', 'Greater Accra', 'active', '2015-06-02', 'Supreme Court Justice with background in criminal and constitutional law.', ARRAY['Criminal Law','Constitutional Law']),
('Mariama Owusu', 'Justice of the Supreme Court', (select id from public.courts where name like '%Supreme Court%' and region = 'Greater Accra' limit 1), 'Supreme Court', 'Greater Accra', 'active', '2018-08-20', 'Youngest Supreme Court Justice, expert in commercial and family law.', ARRAY['Commercial Law','Family Law']),

-- Court of Appeal Justices
('Irene Charity Larbi', 'Justice of the Court of Appeal', (select id from public.courts where name like '%Court of Appeal%' and region = 'Greater Accra' limit 1), 'Court of Appeal', 'Greater Accra', 'active', '2016-03-15', 'Court of Appeal Justice with extensive trial experience.', ARRAY['Criminal Law','Civil Litigation']),
('Henry Kwofie', 'Justice of the Court of Appeal', (select id from public.courts where name like '%Court of Appeal%' and region = 'Ashanti' limit 1), 'Court of Appeal', 'Ashanti', 'active', '2017-09-10', 'Court of Appeal Justice based in Kumasi.', ARRAY['Commercial Law','Land Law']),

-- High Court Judges (Various Regions)
('Alexander Osei', 'High Court Judge', (select id from public.courts where name like '%High Court%' and region = 'Greater Accra' limit 1), 'High Court', 'Greater Accra', 'active', '2015-01-20', 'Commercial Division judge with expertise in banking and finance disputes.', ARRAY['Commercial Law','Banking & Finance']),
('Afia Serwaa Asare-Botwe', 'High Court Judge', (select id from public.courts where name like '%High Court%' and region = 'Greater Accra' limit 1), 'High Court', 'Greater Accra', 'active', '2016-07-12', 'Family Division judge specializing in matrimonial and custody matters.', ARRAY['Family Law','Probate']),
('Eric Baah', 'High Court Judge', (select id from public.courts where name like '%High Court%' and region = 'Ashanti' limit 1), 'High Court', 'Ashanti', 'active', '2014-09-05', 'High Court judge in Kumasi with expertise in land disputes.', ARRAY['Land Law','Civil Litigation']),
('Matilda Dodoo', 'High Court Judge', (select id from public.courts where name like '%High Court%' and region = 'Western' limit 1), 'High Court', 'Western', 'active', '2018-03-22', 'High Court judge in Takoradi handling commercial and criminal matters.', ARRAY['Criminal Law','Commercial Law']),

-- Circuit Court Judges
('Emmanuel Bart-Plange', 'Circuit Court Judge', (select id from public.courts where name like '%Circuit Court%' and region = 'Greater Accra' limit 1), 'Circuit Court', 'Greater Accra', 'active', '2019-06-15', 'Experienced Circuit Court judge in Accra.', ARRAY['Criminal Law','Civil Litigation']),
('Rosemary Baah Tosu', 'Circuit Court Judge', (select id from public.courts where name like '%Circuit Court%' and region = 'Ashanti' limit 1), 'Circuit Court', 'Ashanti', 'active', '2020-08-10', 'Circuit Court judge handling family and civil matters.', ARRAY['Family Law','Civil Litigation']),

-- District Court Magistrates
('Isaac Addo', 'District Court Magistrate', (select id from public.courts where name like '%District Court%' and region = 'Greater Accra' limit 1), 'District Court', 'Greater Accra', 'active', '2021-01-15', 'District Court magistrate with focus on criminal cases.', ARRAY['Criminal Law']),
('Comfort Tamakloe', 'District Court Magistrate', (select id from public.courts where name like '%District Court%' and region = 'Eastern' limit 1), 'District Court', 'Eastern', 'active', '2021-07-20', 'District magistrate in Koforidua.', ARRAY['Criminal Law','Family Law']);

-- Insert some Arbitrators
insert into public.arbitrators (full_name, email, phone, region, country, practice_areas, years_experience, certifications, bio, hourly_rate, currency, is_verified, status) values
('Dr. Kofi Abotsi', 'k.abotsi@arbitration.com.gh', '+233244111222', 'Greater Accra', 'Ghana', ARRAY['Commercial Disputes','Construction','Banking'], 25, ARRAY['CIArb Fellow','ICC Arbitrator'], 'Chartered Arbitrator with 25 years experience in commercial arbitration', 500.00, 'USD', true, 'active'),
('Naa Densua Torkonoo', 'n.torkonoo@adr.com.gh', '+233244333444', 'Greater Accra', 'Ghana', ARRAY['Investment Disputes','Oil & Gas','Mining'], 18, ARRAY['LCIA Arbitrator','ICSID Panelist'], 'International arbitrator specializing in investment and energy disputes', 600.00, 'USD', true, 'active'),
('Emmanuel Akwetey', 'e.akwetey@mediation.com.gh', '+233244555666', 'Ashanti', 'Ghana', ARRAY['Commercial Disputes','Employment','Real Estate'], 15, ARRAY['CIArb Member'], 'Experienced arbitrator based in Kumasi', 300.00, 'USD', true, 'active');

-- Insert some Mediators
insert into public.mediators (full_name, email, phone, region, country, specializations, years_experience, certifications, bio, hourly_rate, currency, is_verified, status) values
('Joyce Bamford-Addo', 'j.bamford@mediation.com.gh', '+233244777888', 'Greater Accra', 'Ghana', ARRAY['Family Disputes','Probate','Commercial'], 20, ARRAY['Accredited Mediator','Family Mediation Certificate'], 'Senior mediator specializing in family and estate disputes', 150.00, 'GHS', true, 'active'),
('Isaac Mensah', 'i.mensah@adr-ghana.com', '+233244999000', 'Greater Accra', 'Ghana', ARRAY['Commercial Disputes','Employment','Contract'], 12, ARRAY['Certified Commercial Mediator'], 'Commercial mediator with background in corporate law', 200.00, 'GHS', true, 'active'),
('Adwoa Safo', 'a.safo@mediate.com.gh', '+233244111333', 'Western', 'Ghana', ARRAY['Community Disputes','Land Disputes','Family'], 10, ARRAY['Community Mediation Certificate'], 'Community-focused mediator in Western Region', 100.00, 'GHS', true, 'active');
