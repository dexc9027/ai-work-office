// Static game content: grades, habits, departments, industries, proposals.
// No logic lives here, so this is the file to edit when you want more variety.

export const GRADES = [
  { id: 'intern', n: 'Intern', pay: 0.35, out: 0.35 },
  { id: 'junior', n: 'Junior', pay: 0.68, out: 0.66 },
  { id: 'mid', n: 'Mid-level', pay: 1, out: 1 },
  { id: 'senior', n: 'Senior', pay: 1.5, out: 1.5 },
  { id: 'exec', n: 'Executive', pay: 2.3, out: 2.1 },
];

// out: work output. offer: how often rivals call. money / title: what sways them.
// loyal: pull towards staying. mood: morale drift. team: effect on colleagues.
export const HABITS = {
  money: { n: 'Money-driven', d: 'Follows the best salary. Counter-offers in cash work well.', offer: 1.7, money: 1.6, acts: ['checking salary surveys', 'asking about the bonus'] },
  loyal: { n: 'Loyal', d: 'Rarely leaves, even for more money.', offer: 0.4, loyal: 1.3, acts: ['wearing the company hoodie', 'showing a new hire around'] },
  ambitious: { n: 'Ambitious', d: 'Wants a bigger title. A promotion beats a raise.', out: 1.06, offer: 1.3, title: 1.3, acts: ['volunteering for the big project', 'updating their career plan'] },
  hopper: { n: 'Job hopper', d: 'Always open to a new employer.', offer: 2.1, loyal: -0.7, acts: ['polishing a CV', 'taking a call in the stairwell'] },
  family: { n: 'Family first', d: 'Leaves on time. Dislikes overtime, values stability.', out: 0.97, offer: 0.7, loyal: 0.4, acts: ['calling home', 'packing up at 6 sharp'] },
  owl: { n: 'Night owl', d: 'Slow mornings, brilliant evenings.', out: 1.05, acts: ['waking up slowly', 'sending ideas at 2 a.m.'] },
  perfect: { n: 'Perfectionist', d: 'High quality, never quite finished.', out: 1.04, mood: -2, acts: ['fixing a comma', 'redoing slide 14 again'] },
  workaholic: { n: 'Workaholic', d: 'Huge output, burns out faster.', out: 1.16, mood: -6, acts: ['eating lunch at the desk', 'answering email while walking'] },
  social: { n: 'Social butterfly', d: 'Lifts the mood of the whole department.', out: 0.97, team: 1.2, acts: ['organising Friday lunch', 'telling a story by the printer'] },
  gossip: { n: 'Gossip', d: 'Spreads rumours that lower morale nearby.', out: 0.96, team: -1.3, acts: ['whispering in the corridor', 'reading into a calendar invite'] },
  late: { n: 'Always late', d: 'Arrives after everyone else.', out: 0.92, acts: ['sneaking in at 10:20', 'blaming the traffic'] },
  coffee: { n: 'Coffee addict', d: 'Runs on espresso.', out: 1.03, acts: ['making a fourth coffee', 'descaling the coffee machine'] },
  mentor: { n: 'Mentor', d: 'Helps the department learn faster.', team: 0.5, grow: 1, loyal: 0.3, acts: ['reviewing a junior’s work', 'drawing on the whiteboard'] },
  quiet: { n: 'Quiet achiever', d: 'Delivers without fuss, may leave without warning.', out: 1.08, acts: ['working with headphones on', 'closing tickets quietly'] },
  frugal: { n: 'Frugal', d: 'Hates waste, happy with modest pay.', offer: 0.8, money: 0.7, acts: ['switching off the lights', 'reusing a paper cup'] },
  gamer: { n: 'Secret gamer', d: 'Plays a round between tasks. Good under pressure.', out: 0.98, mood: 3, acts: ['alt-tabbing quickly', 'on level 47'] },
};

export const FIRST = 'Aisha,Alex,Amir,Ana,Andre,Aria,Ben,Bianca,Carlos,Chen,Chloe,Daniel,Darius,Devi,Diego,Elena,Emma,Ethan,Farah,Felix,Grace,Hana,Haruto,Hassan,Ines,Isaac,Ivy,Jamal,Jasmine,Jia,Jonas,Julia,Kai,Kavya,Kenji,Lara,Leo,Li Wei,Lina,Lucas,Mai,Marcus,Maya,Mei,Mina,Nadia,Nikhil,Noah,Nora,Oliver,Omar,Owen,Priya,Quinn,Rachel,Rafael,Ravi,Rosa,Sam,Sara,Siti,Sofia,Tariq,Theo,Tomas,Uma,Victor,Wen,Yara,Yuki,Zara,Zoe,Adam,Akira,Alina,Anton,Asha,Aziz,Beatriz,Bilal,Camila,Cheng,Clara,Damian,Dina,Edwin,Eva,Faisal,Fiona,Gita,Hugo,Hui Min,Ibrahim,Irene,Jade,Joel,Karim,Kiran,Layla,Liam,Luis,Malik,Marta,Miguel,Mila,Min Jun,Naomi,Nina,Olga,Pablo,Pavel,Rania,Ren,Rohan,Ruth,Salma,Sana,Simon,Sven,Tara,Thabo,Tina,Umar,Vera,Wei Ling,Xavier,Yasmin,Yusuf,Zain'.split(',');
export const LAST = 'Abdullah,Ahmad,Andersson,Baker,Bianchi,Chan,Chowdhury,Costa,Cruz,Das,Dubois,Evans,Fernandez,Fischer,Garcia,Goh,Gupta,Haddad,Ho,Ibrahim,Ito,Jensen,Kaur,Khan,Kim,Kowalski,Kumar,Lam,Lee,Lim,Lopez,Martin,Mensah,Mori,Murphy,Nair,Ng,Nguyen,Novak,Okafor,Ong,Park,Patel,Pereira,Raman,Rossi,Santos,Sato,Schmidt,Silva,Singh,Tan,Teo,Torres,Tran,Wang,Weber,Wong,Yamada,Yusof,Zhang'.split(',');
export const RIVALS = 'Northgate Group,Bluepeak,Orion Partners,Kestrel & Co,Summit Labs,Harbour Nine,Vertex Global,Redwood Systems,Pacific Crest,Lumen Holdings'.split(',');
export const CLIENTS = 'Aster Foods,Bright Harbour,Cobalt Air,Delta Rail,Evergreen Trust,Fairway Hotels,Granite Bank,Helio Energy,Ironbridge,Juniper Health,Kingsley Group,Lotus Retail,Meridian Port,Nova Telecom,Oakline,Peninsula Water,Quarry Steel,Riverstone,Silverline,Trident Marine,Union Mutual,Violet Media,Westfield Council,Zenith Motors'.split(',');

// role: [id, name, monthly base pay at mid-level, kind, starting grades]
// kind: c = C-level (own room), m = manager (own room), i = individual
// The first grade listed for each role is the one a small company starts with.
const R = (id, n, base, kind, start = '', small = true) => ({ id, n, base, kind, start: start ? start.split(',') : [], small });

export const DEPTS = [
  { id: 'exec', n: 'Executive Office', s: 'C-Level', fn: 'lead', grp: 'Leadership', floor: 10, hue: 42, roles: [
    R('ceo', 'Chief Executive Officer (CEO)', 9500, 'c', 'exec'), R('coo', 'Chief Operating Officer (COO)', 8200, 'c', 'exec'),
    R('cfo', 'Chief Financial Officer (CFO)', 8200, 'c', 'exec'), R('cto', 'Chief Technology Officer (CTO)', 8500, 'c', 'exec'),
    R('cmo', 'Chief Marketing Officer (CMO)', 7600, 'c', 'exec', false), R('chro', 'Chief HR Officer (CHRO)', 7400, 'c', 'exec', false)] },
  { id: 'mgmt', n: 'Management Office', s: 'Management', fn: 'lead', grp: 'Leadership', floor: 9, hue: 28, roles: [
    R('gm', 'General Manager', 6800, 'm', 'senior'), R('opm', 'Operations Manager', 5800, 'm', 'senior', false), R('strat', 'Strategy Analyst', 5000, 'i', 'mid', false)] },
  { id: 'finance', n: 'Finance', s: 'Finance', fn: 'finance', grp: 'Business', floor: 9, hue: 150, roles: [
    R('finm', 'Finance Manager', 5800, 'm', 'senior'), R('ctrl', 'Financial Controller', 5200, 'i', 'senior', false), R('acc', 'Accountant', 4000, 'i', 'mid,junior'),
    R('pay', 'Payroll Specialist', 3700, 'i', 'mid', false), R('aud', 'Internal Auditor', 4600, 'i', 'mid', false)] },
  { id: 'legal', n: 'Legal & Compliance', s: 'Legal', fn: 'legal', grp: 'Business', floor: 9, hue: 265, roles: [
    R('legm', 'Head of Legal', 6600, 'm', 'senior'), R('compl', 'Compliance Officer', 4700, 'i', 'mid', false)] },
  { id: 'hr', n: 'Human Resources', s: 'HR', fn: 'hr', grp: 'Business', floor: 8, hue: 340, roles: [
    R('hrm', 'HR Manager', 5400, 'm', 'senior'), R('rec', 'Recruiter (Hiring)', 3900, 'i', 'mid'), R('hrbp', 'HR Business Partner', 4300, 'i', 'mid', false), R('trn', 'Training Specialist', 3900, 'i', 'junior', false)] },
  { id: 'admin', n: 'Administration', s: 'Admin', fn: 'admin', grp: 'Business', floor: 8, hue: 200, roles: [
    R('adm', 'Office Manager', 4200, 'm', 'senior'), R('recp', 'Receptionist', 2800, 'i', 'junior'), R('fac', 'Facilities Coordinator', 3200, 'i', 'mid', false), R('proc', 'Procurement Officer', 3900, 'i', 'mid', false)] },
  { id: 'sales', n: 'Sales', s: 'Sales', fn: 'sales', grp: 'Business', floor: 7, hue: 18, roles: [
    R('salm', 'Sales Manager', 5800, 'm', 'senior'), R('ae', 'Account Executive', 4500, 'i', 'senior,mid'), R('srep', 'Sales Representative', 3500, 'i', 'mid,junior', false), R('pres', 'Pre-sales Consultant', 4800, 'i', 'mid', false)] },
  { id: 'marketing', n: 'Marketing', s: 'Marketing', fn: 'marketing', grp: 'Business', floor: 7, hue: 312, roles: [
    R('mktm', 'Marketing Manager', 5500, 'm', 'senior'), R('dig', 'Digital Marketer', 4000, 'i', 'mid'), R('cont', 'Content Creator', 3600, 'i', 'junior', false), R('brnd', 'Brand Designer', 4100, 'i', 'mid', false)] },
  { id: 'pmo', n: 'Project Management', s: 'PM', fn: 'deliver', grp: 'IT', floor: 6, hue: 188, roles: [
    R('pmm', 'Head of Project Management', 6300, 'm', 'senior'), R('pm', 'Project Manager (PM)', 5600, 'i', 'senior,mid'), R('sm', 'Scrum Master', 5000, 'i', 'mid', false)] },
  { id: 'ba', n: 'Business Analysis', s: 'BA', fn: 'deliver', grp: 'IT', floor: 6, hue: 96, roles: [
    R('bam', 'Lead Business Analyst', 5700, 'm', 'senior'), R('ba', 'Business Analyst (BA)', 4900, 'i', 'mid,junior'), R('ux', 'UX Designer', 4900, 'i', 'mid', false)] },
  { id: 'se', n: 'Software Engineering', s: 'SE', fn: 'deliver', grp: 'IT', floor: 5, hue: 214, roles: [
    R('sem', 'Engineering Manager', 7000, 'm', 'senior'), R('arch', 'Solution Architect', 6800, 'i', 'senior', false), R('be', 'Backend Engineer (SE)', 5700, 'i', 'senior,mid,junior'),
    R('fe', 'Frontend Engineer (SE)', 5500, 'i', 'mid,junior'), R('mob', 'Mobile Engineer (SE)', 5600, 'i', 'mid', false)] },
  { id: 'qa', n: 'Quality Assurance', s: 'QA', fn: 'deliver', grp: 'IT', floor: 4, hue: 72, roles: [
    R('qam', 'QA Manager', 5700, 'm', 'senior'), R('qae', 'QA Engineer', 4500, 'i', 'mid,junior'), R('sdet', 'Automation Tester', 5000, 'i', 'mid', false)] },
  { id: 'devops', n: 'DevOps', s: 'DevOps', fn: 'infra', grp: 'IT', floor: 4, hue: 245, roles: [
    R('dom', 'DevOps Lead', 6600, 'm', 'senior'), R('doe', 'DevOps Engineer', 5800, 'i', 'mid', false), R('sre', 'Site Reliability Engineer', 6000, 'i', 'mid', false)] },
  { id: 'infra', n: 'Infrastructure', s: 'Infra', fn: 'infra', grp: 'IT', floor: 3, hue: 170, roles: [
    R('infm', 'Infrastructure Manager', 6100, 'm', 'senior'), R('sys', 'System Administrator', 4600, 'i', 'mid'), R('net', 'Network Engineer', 4900, 'i', 'mid', false), R('cloud', 'Cloud Engineer', 5700, 'i', 'mid', false), R('dba', 'Database Administrator', 5300, 'i', 'mid', false)] },
  { id: 'security', n: 'Cyber Security', s: 'Security', fn: 'security', grp: 'IT', floor: 3, hue: 356, roles: [
    R('secm', 'Security Manager', 6600, 'm', 'senior'), R('soc', 'Security Analyst', 5200, 'i', 'mid', false), R('pen', 'Penetration Tester', 5700, 'i', 'mid', false)] },
  { id: 'itsup', n: 'IT Support', s: 'IT Support', fn: 'itsup', grp: 'IT', floor: 2, hue: 130, roles: [
    R('itsm', 'IT Support Manager', 4800, 'm', 'senior'), R('hd', 'Helpdesk Technician', 3200, 'i', 'mid,junior,intern'), R('dsk', 'Desktop Engineer', 3600, 'i', 'mid', false)] },
  { id: 'cs', n: 'Customer Service', s: 'Service', fn: 'support', grp: 'Business', floor: 2, hue: 52, roles: [
    R('csm', 'Customer Service Manager', 4600, 'm', 'senior'), R('csa', 'Service Agent', 2900, 'i', 'mid,junior'), R('csx', 'Customer Success Manager', 4000, 'i', 'mid', false)] },
];

export const FN_NAME = { lead: 'Leadership', finance: 'Finance', legal: 'Legal', hr: 'HR', admin: 'Administration', sales: 'Sales', marketing: 'Marketing', deliver: 'Delivery', infra: 'Infrastructure', security: 'Security', itsup: 'IT Support', support: 'Customer service', rnd: 'Research' };

// Industry: vol = market swings, direct = material cost share of project price, pay = salary level.
const ops = (n, s, site, roles) => ({ id: 'ops', n, s, fn: 'deliver', grp: 'Operations', site, floor: 1, hue: 32, roles });
export const INDUSTRIES = [
  { id: 'software', n: 'Software & SaaS', d: 'High margins, talent is hard to keep.', vol: 0.05, direct: 0.12, pay: 1.1, product: 'cloud platform', jobs: ['Mobile app build', 'Platform migration', 'Customer portal', 'Data dashboard', 'Payment integration'],
    ops: ops('Product & Innovation', 'Product', 'Innovation Studio', [R('opsm', 'Head of Product', 6400, 'm', 'senior'), R('po', 'Product Owner', 5400, 'i', 'mid'), R('dsci', 'Data Scientist', 5900, 'i', 'mid', false), R('pdes', 'Product Designer', 4900, 'i', 'mid', false)]) },
  { id: 'banking', n: 'Fintech & Payments', d: 'Earns an MDR on every payment its merchants take. Strict regulators.', earns: 'mdr', vol: 0.05, direct: 0.14, pay: 1.15, product: 'payment gateway', jobs: ['Card terminals', 'Online checkout', 'QR payments', 'In-app payments', 'Subscription billing'],
    ops: ops('Merchant Services', 'Merchants', 'Payments Hub', [R('opsm', 'Head of Merchant Services', 5900, 'm', 'senior'), R('risk', 'Risk and Fraud Analyst', 5200, 'i', 'mid'), R('onb', 'Merchant Onboarding Officer', 4300, 'i', 'mid,junior'), R('settle', 'Settlement Officer', 3600, 'i', 'junior', false)]) },
  { id: 'ecommerce', n: 'E-commerce & Retail', d: 'Fast sales, thin margins, busy seasons.', vol: 0.08, direct: 0.3, pay: 0.95, product: 'online store', jobs: ['Marketplace launch', 'Private label range', 'Bulk retail order', 'Flash sale partnership', 'Loyalty scheme'],
    ops: ops('Warehouse & Fulfilment', 'Warehouse', 'East Warehouse', [R('opsm', 'Warehouse Manager', 4800, 'm', 'senior'), R('merch', 'Merchandiser', 3900, 'i', 'mid'), R('pick', 'Fulfilment Associate', 2700, 'i', 'mid,junior'), R('inv', 'Inventory Planner', 3900, 'i', 'mid', false)]) },
  { id: 'manufacturing', n: 'Manufacturing', d: 'Big orders, machines and safety matter.', vol: 0.06, direct: 0.33, pay: 0.95, product: 'production line', jobs: ['Component order', 'Assembly contract', 'Custom tooling', 'Export batch', 'Packaging run'],
    ops: ops('Factory & Production', 'Factory', 'North Factory', [R('opsm', 'Plant Manager', 5600, 'm', 'senior'), R('prod', 'Production Supervisor', 4200, 'i', 'senior'), R('tech', 'Machine Technician', 3400, 'i', 'mid,junior'), R('safe', 'Safety Officer', 3900, 'i', 'mid', false)]) },
  { id: 'healthcare', n: 'Healthcare', d: 'Steady demand, reputation is everything.', vol: 0.03, direct: 0.24, pay: 1.05, product: 'patient care service', jobs: ['Corporate health plan', 'Clinic partnership', 'Screening programme', 'Telehealth rollout', 'Records system'],
    ops: ops('Clinical Services', 'Clinic', 'Care Clinic', [R('opsm', 'Medical Director', 8200, 'm', 'senior'), R('doc', 'Doctor', 7400, 'i', 'mid'), R('nurse', 'Nurse', 4000, 'i', 'mid,junior'), R('phar', 'Pharmacist', 4700, 'i', 'mid', false)]) },
  { id: 'construction', n: 'Construction & Property', d: 'Huge projects, delays are expensive.', vol: 0.08, direct: 0.35, pay: 1, product: 'building portfolio', jobs: ['Office refurbishment', 'School wing', 'Residential block', 'Car park extension', 'Bridge repair'],
    ops: ops('Site Operations', 'Site Ops', 'Project Site', [R('opsm', 'Construction Manager', 5900, 'm', 'senior'), R('civ', 'Civil Engineer', 5000, 'i', 'mid'), R('sup', 'Site Supervisor', 4000, 'i', 'mid,junior'), R('qs', 'Quantity Surveyor', 4600, 'i', 'mid', false)]) },
  { id: 'hospitality', n: 'Hotels, Food & Beverage', d: 'Guests, service and seasonal swings.', vol: 0.09, direct: 0.28, pay: 0.88, product: 'guest experience', jobs: ['Corporate catering', 'Wedding package', 'Franchise outlet', 'Conference booking', 'Airline meals'],
    ops: ops('Hotel & Kitchen', 'Hotel', 'Harbour Hotel', [R('opsm', 'Hotel Manager', 4900, 'm', 'senior'), R('chef', 'Chef', 4100, 'i', 'senior'), R('host', 'Guest Service Officer', 2800, 'i', 'mid,junior'), R('evt', 'Event Planner', 3600, 'i', 'mid', false)]) },
  { id: 'logistics', n: 'Logistics & Transport', d: 'Volume business, fuel prices hurt.', vol: 0.07, direct: 0.32, pay: 0.92, product: 'delivery network', jobs: ['Regional delivery contract', 'Cold chain route', 'Port clearance', 'Fleet lease', 'Same-day courier'],
    ops: ops('Fleet & Distribution', 'Fleet', 'Port Depot', [R('opsm', 'Fleet Manager', 4900, 'm', 'senior'), R('disp', 'Dispatcher', 3300, 'i', 'mid'), R('driv', 'Driver', 2900, 'i', 'mid,junior'), R('cust', 'Customs Specialist', 4000, 'i', 'mid', false)]) },
  { id: 'media', n: 'Media & Gaming', d: 'Hit driven. Big wins, big flops.', vol: 0.11, direct: 0.16, pay: 1, product: 'game catalogue', jobs: ['Licensed game', 'Streaming series', 'Ad production', 'Live event', 'Mobile game port'],
    ops: ops('Creative Studio', 'Studio', 'Studio Loft', [R('opsm', 'Creative Director', 6000, 'm', 'senior'), R('gdes', 'Game Designer', 4900, 'i', 'mid'), R('art', '3D Artist', 4400, 'i', 'mid,junior'), R('prodr', 'Producer', 5000, 'i', 'mid', false)]) },
  { id: 'education', n: 'Education', d: 'Loyal customers, slow and steady growth.', vol: 0.03, direct: 0.18, pay: 0.9, product: 'learning programme', jobs: ['Corporate training', 'Curriculum design', 'Exam platform', 'Language course', 'School partnership'],
    ops: ops('Academic Affairs', 'Academic', 'Learning Campus', [R('opsm', 'Academic Director', 5400, 'm', 'senior'), R('lect', 'Lecturer', 4400, 'i', 'mid,junior'), R('curr', 'Curriculum Designer', 4000, 'i', 'mid'), R('stud', 'Student Advisor', 3200, 'i', 'mid', false)]) },
];

// Departments HR can open when you ask. The last entry is the fallback for any other name.
export const NEW_DEPTS = [
  { re: /data|analytic|\bbi\b/i, n: 'Data & Analytics', fn: 'rnd', roles: [['Data Analyst', 4900], ['Data Engineer', 5600]] },
  { re: /\bai\b|artificial|automation|machine learning|robot/i, n: 'AI & Automation', fn: 'rnd', roles: [['AI Engineer', 6400], ['Automation Specialist', 5300]] },
  { re: /research|r ?& ?d|\brnd\b|innovation|\blab\b/i, n: 'Research & Development', fn: 'rnd', roles: [['Research Engineer', 5700], ['Innovation Analyst', 4800]] },
  { re: /customer success|customer experience|call cent|after.?sales/i, n: 'Customer Success', fn: 'support', roles: [['Success Specialist', 4000], ['Onboarding Specialist', 3700]] },
  { re: /public relation|\bpr\b|communication|social media|event/i, n: 'Public Relations', fn: 'marketing', roles: [['PR Specialist', 4200], ['Communications Officer', 3900]] },
  { re: /business development|partner|international|export/i, n: 'Business Development', fn: 'sales', roles: [['Partnership Manager', 4800], ['Market Developer', 4000]] },
  { re: /risk|audit|governance|compliance|esg|sustainab/i, n: 'Risk & Governance', fn: 'legal', roles: [['Risk Analyst', 4900], ['Governance Officer', 4500]] },
  { re: /train|learning|talent|culture|wellness|people/i, n: 'Training & Culture', fn: 'hr', roles: [['Trainer', 3900], ['Culture Officer', 3700]] },
  { re: /procure|purchas|supply|facilit/i, n: 'Procurement', fn: 'admin', roles: [['Buyer', 3900], ['Vendor Manager', 4400]] },
  { re: /invest|treasury|tax/i, n: 'Treasury & Investment', fn: 'finance', roles: [['Treasury Analyst', 4800], ['Investment Analyst', 5200]] },
  { re: /network|cloud|platform/i, n: 'Cloud Platform', fn: 'infra', roles: [['Platform Engineer', 5900], ['Cloud Administrator', 5000]] },
  { re: /sales/i, n: 'Sales Expansion', fn: 'sales', roles: [['Sales Executive', 4000], ['Lead Generator', 3300]] },
  { re: /marketing|brand|growth/i, n: 'Growth Marketing', fn: 'marketing', roles: [['Growth Marketer', 4400], ['Campaign Specialist', 3900]] },
  { re: /./, n: '', fn: 'deliver', roles: [['Specialist', 4600], ['Coordinator', 3900]] },
];

// Proposals. c = cost and gain = income, both as a share of monthly company cost.
// mrrp = change in monthly revenue. p/win/lose = a gamble. no = the "leave it" option.
const o = (l, fx = {}) => ({ l, ...fx });
const no = (l = 'Decline', fx = {}) => ({ l, no: true, ...fx });
const T = (id, t, d, ...opts) => ({ id, t, d, opts });

export const PROPOSALS = {
  lead: [
    T('expand', 'Enter a neighbouring market', 'We see demand for our {product} across the border. It needs a local launch budget and could miss.', o('Launch fully', { c: 0.4, p: 0.6, win: { mrrp: 0.1, rep: 3 }, lose: { mrrp: 0.01, rep: -1 } }), o('Small pilot first', { c: 0.12, p: 0.7, win: { mrrp: 0.03 }, lose: {} }), no('Stay focused here')),
    T('price', 'Raise prices by 4%', 'Costs went up this year. Most customers would accept a small increase, a few would leave.', o('Raise prices', { p: 0.65, win: { mrrp: 0.035 }, lose: { mrrp: -0.02, rep: -3 } }), no('Keep prices', {})),
    T('acquire', 'Buy a small competitor', '{rival} is selling a small unit with loyal customers. Integration will be bumpy.', o('Buy it', { c: 1.1, p: 0.62, win: { mrrp: 0.22, rep: 3 }, lose: { mrrp: 0.05, morale: -5 } }), no('Pass')),
    T('process', 'Simplify approvals between departments', 'Work waits for signatures. A two-week clean-up would speed everybody up.', o('Do it', { c: 0.03, morale: 3, prod: 2 }), no('Not now', { morale: -1 })),
    T('retreat', 'Leadership retreat at a resort', 'Three days off-site to align the managers. Nice, but not cheap.', o('Approve', { c: 0.12, morale: 2 }), o('One day in the boardroom', { c: 0.01, morale: 1 }), no('Skip it')),
  ],
  finance: [
    T('collect', 'Chase overdue invoices', 'Customers owe us money past 60 days. A collection push brings most of it in but annoys some.', o('Push firmly', { gain: 0.14, rep: -1 }), o('Polite reminders', { gain: 0.07 }), no('Write it off', { c: 0.01 })),
    T('lease', 'Renegotiate the office lease', 'The landlord offers cash back if we commit for two more years.', o('Commit', { gain: 0.09 }), no('Stay flexible')),
    T('erp', 'Replace the accounting system', 'The current one needs manual fixes every month end.', o('Buy the new system', { c: 0.1, mrrp: 0.012, morale: 1 }), no('Keep the old one', { morale: -1 })),
    T('invest', 'Put spare cash in a 12-month fund', 'A cautious fund for idle cash. Usually earns, sometimes loses.', o('Invest', { p: 0.72, win: { gain: 0.09 }, lose: { c: 0.12 } }), no('Keep it liquid')),
    T('travel', 'Cut the travel budget', 'Video calls can replace half of our trips. Sales will grumble.', o('Cut it', { gain: 0.05, morale: -1 }), no('Leave it')),
  ],
  legal: [
    T('suit', 'A former supplier is suing us', 'They claim we broke the contract. Our case is decent, not perfect.', o('Settle quietly', { c: 0.1 }), o('Fight in court', { p: 0.6, win: { rep: 2, c: 0.04 }, lose: { c: 0.28, rep: -4 } })),
    T('patent', 'Protect our {product} with a patent', 'Filing costs money now and keeps copycats away later.', o('File it', { c: 0.05, prod: 3, rep: 1 }), no('Skip it')),
    T('comply', 'New regulation arrives next quarter', 'We can prepare properly or hope the inspectors start elsewhere.', o('Prepare now', { c: 0.05, rep: 1 }), no('Take the risk', { p: 0.6, win: {}, lose: { c: 0.2, rep: -5 } })),
  ],
  hr: [
    T('train', 'Company-wide training week', 'Outside trainers for every department. People learn, and feel invested in.', o('Approve', { c: 0.07, skill: 2, morale: 3 }), o('Online courses only', { c: 0.02, skill: 1 }), no()),
    T('insure', 'Better medical insurance', 'Staff asked for family cover. It is the top reason people mention when they leave.', o('Upgrade the plan', { c: 0.1, morale: 6 }), no('Keep the current plan', { morale: -2 })),
    T('team', 'Team building day', 'One day out with food and games for everybody.', o('Book it', { c: 0.05, morale: 4 }), o('Pizza in the office', { c: 0.01, morale: 1 }), no('Skip', { morale: -1 })),
    T('flex', 'Two days a week from home', 'Most departments want it. A few managers worry about control.', o('Allow it', { morale: 5, p: 0.75, win: {}, lose: { prod: -3 } }), no('Office only', { morale: -4 })),
    T('intern', 'University internship programme', 'Cheap help today and first pick of the graduates tomorrow.', o('Start it', { c: 0.03, rep: 2, brand: 2 }), no()),
  ],
  admin: [
    T('reno', 'Refresh the office', 'Worn carpets and flickering lights. The mood would improve.', o('Full renovation', { c: 0.22, morale: 6, rep: 1 }), o('Repaint and new lights', { c: 0.05, morale: 3 }), no('Leave it', { morale: -1 })),
    T('chairs', 'Replace the chairs', 'Three back-pain complaints this month.', o('Buy good chairs', { c: 0.04, morale: 3 }), no('Not this year', { morale: -2 })),
    T('vendor', 'Switch the office supplier', 'A new supplier is cheaper. Quality looks similar.', o('Switch', { p: 0.8, win: { gain: 0.04 }, lose: { morale: -2 } }), no('Keep the current one')),
    T('coffee', 'A proper coffee machine for every floor', 'The queue on 8F is legendary.', o('Order them', { c: 0.025, morale: 3 }), no('Instant is fine', { morale: -1 })),
  ],
  sales: [
    T('crm', 'New customer management tool', 'We lose leads in spreadsheets. This tool fixes that.', o('Buy it', { c: 0.06, mrrp: 0.015 }), no()),
    T('fair', 'Booth at the industry trade fair', 'Two thousand buyers in one hall. Results depend on the crowd.', o('Large booth', { c: 0.13, p: 0.6, win: { mrrp: 0.03, brand: 5 }, lose: { brand: 2 } }), o('Small booth', { c: 0.05, p: 0.6, win: { mrrp: 0.012, brand: 2 }, lose: { brand: 1 } }), no('Skip this year')),
    T('discount', 'Discount to keep a big customer', '{client} wants 15% off or they will look around.', o('Give the discount', { mrrp: -0.008 }), no('Hold the price', { p: 0.55, win: {}, lose: { mrrp: -0.045 } })),
    T('bonus', 'Commission boost this quarter', 'Pay more per signed deal and the team will push harder.', o('Approve', { c: 0.05, mrrp: 0.012, mdept: 6 }), no('No change', { mdept: -2 })),
  ],
  marketing: [
    T('video', 'Short video campaign', 'A light, funny series about our {product}. It could take off or sink.', o('Full budget', { c: 0.12, p: 0.58, win: { brand: 9, mrrp: 0.02 }, lose: { brand: 1 } }), o('Half budget', { c: 0.05, p: 0.58, win: { brand: 4, mrrp: 0.009 }, lose: { brand: 1 } }), no()),
    T('celeb', 'Celebrity ambassador', 'A famous face for one year. Expensive, and scandals happen.', o('Sign the celebrity', { c: 0.45, p: 0.5, win: { brand: 14, mrrp: 0.035 }, lose: { brand: 2, rep: -4 } }), no('Too risky')),
    T('site', 'Rebuild the website', 'Ours looks ten years old and visitors leave quickly.', o('Rebuild it', { c: 0.07, brand: 4, mrrp: 0.008 }), no('Later')),
    T('csr', 'Sponsor a local charity run', 'Good for the community and for our name.', o('Sponsor it', { c: 0.03, rep: 2, brand: 2, morale: 1 }), no()),
  ],
  deliver: [
    T('tools', 'Better tools for the team', 'We lose hours every week to slow equipment and licences.', o('Buy them', { c: 0.06, prod: 3, mdept: 5 }), no('Make do', { mdept: -3 })),
    T('debt', 'Two weeks to clean up old work', 'Shortcuts from last year slow us down. No visible result, but faster afterwards.', o('Take the two weeks', { c: 0.05, prod: 5 }), no('Keep shipping', { prod: -2 })),
    T('feature', 'Big improvement to the {product}', 'Customers have asked for this for months. We can build it with a small budget.', o('Build it', { c: 0.14, p: 0.72, win: { mrrp: 0.03, prod: 4 }, lose: { prod: 1 } }), no('Not now')),
    T('defect', 'Defect found just before release', 'We can fix it first or ship and patch later.', o('Fix it first', { c: 0.04, prod: 1 }), o('Ship now', { p: 0.6, win: { rep: 1 }, lose: { rep: -5, mrrp: -0.01 } })),
    T('contract', 'Bring in contractors for a month', 'Extra hands to catch up on the backlog.', o('Bring them in', { c: 0.09, boost: 0.15 }), no('We manage')),
    T('reuse', 'Turn our best work into a template', 'A little effort now makes similar jobs cheaper later.', o('Approve', { c: 0.03, prod: 2, mrrp: 0.004 }), no()),
  ],
  infra: [
    T('cloud', 'Move old servers to the cloud', 'The hardware is out of warranty. Moving costs money but cuts outages.', o('Move everything', { c: 0.13, infra: 14, mrrp: 0.008 }), o('Critical systems only', { c: 0.06, infra: 7 }), no('Keep the servers', { infra: -5 })),
    T('backup', 'Second backup site', 'If this building goes dark, so do we.', o('Build it', { c: 0.05, infra: 8 }), no('Accept the risk', { infra: -2 })),
    T('finops', 'Clean up unused cloud servers', 'Someone left forty machines running since March.', o('Clean up', { gain: 0.04 }), no('Leave them')),
    T('monitor', 'Round-the-clock monitoring', 'We hear about outages from customers. That should change.', o('Set it up', { c: 0.04, infra: 6, rep: 1 }), no()),
  ],
  security: [
    T('pentest', 'Hire ethical hackers to test us', 'Better they find the holes than somebody else.', o('Full test', { c: 0.07, secu: 14, rep: 1 }), o('Website only', { c: 0.03, secu: 6 }), no('Not needed', { secu: -3 })),
    T('mfa', 'Two-step login for everybody', 'Mildly annoying, very effective.', o('Roll it out', { c: 0.015, secu: 9, morale: -1 }), no('Too annoying', { secu: -4 })),
    T('phish', 'Phishing drill', 'Last time a third of the company clicked the fake prize email.', o('Run the drill', { c: 0.01, secu: 5 }), no()),
    T('patch', 'Urgent patch this weekend', 'A known weakness affects our systems. Patching means a few hours offline.', o('Patch now', { c: 0.01, secu: 6 }), no('Wait for the next window', { p: 0.8, win: {}, lose: { c: 0.18, rep: -5, secu: -5 } })),
  ],
  itsup: [
    T('laptop', 'Replace the oldest laptops', 'Some take ten minutes to start.', o('Replace them', { c: 0.07, morale: 4, prod: 1 }), o('Add memory instead', { c: 0.02, morale: 1 }), no('They still work', { morale: -2 })),
    T('selfserve', 'Self-service help page', 'Half of our tickets are password resets.', o('Build it', { c: 0.02, morale: 2 }), no()),
    T('license', 'Remove unused software licences', 'We pay for 60 accounts nobody opens.', o('Remove them', { gain: 0.03 }), no('Keep them')),
  ],
  support: [
    T('chatbot', 'Chatbot for simple questions', 'Faster answers at night. Some customers will hate it.', o('Launch it', { c: 0.05, p: 0.7, win: { mrrp: 0.012, rep: 1 }, lose: { rep: -2 } }), no('Humans only')),
    T('refund', 'Refund an angry customer', '{client} posted a bad review and wants money back.', o('Refund and apologise', { c: 0.025, rep: 2 }), no('Refuse', { rep: -3 })),
    T('hours', 'Weekend service hours', 'Customers ask for it. The team would need extra pay.', o('Open weekends', { c: 0.05, mrrp: 0.012, mdept: -3 }), no('Weekdays only')),
  ],
  rnd: [
    T('proto', 'Fund a prototype', 'We have an idea that could become a new product line. Most ideas fail.', o('Fund it', { c: 0.15, p: 0.45, win: { mrrp: 0.05, prod: 5 }, lose: { prod: 2 } }), o('Weekend experiment', { c: 0.02, p: 0.35, win: { mrrp: 0.01, prod: 2 }, lose: {} }), no()),
    T('paper', 'Publish our findings', 'It makes us look smart, and tells rivals a little.', o('Publish', { rep: 3, brand: 2 }), no('Keep it secret')),
  ],
};

export const INDUSTRY_EVENTS = {
  software: [T('i-open', 'Release part of the platform as open source', 'Developers would love it. Rivals would read it.', o('Release it', { brand: 6, rep: 2, p: 0.8, win: {}, lose: { mrrp: -0.01 } }), no()), T('i-sla', '{client} wants a stricter uptime promise', 'They will pay more, with penalties if we fail.', o('Agree', { p: 0.7, win: { mrrp: 0.03 }, lose: { c: 0.12, rep: -2 } }), no())],
  banking: [T('i-audit', 'The regulator announces an inspection', 'We have three weeks to get the paperwork right.', o('Bring in specialists', { c: 0.09, rep: 2 }), o('Handle it ourselves', { p: 0.6, win: { rep: 1 }, lose: { c: 0.25, rep: -5 } })), T('i-fee', 'The card schemes raise their fees by 0.05 points', 'Interchange and scheme fees come out of our MDR. We can pass the increase on to merchants or pay it ourselves.', o('Pass it on to merchants', { fee: 0.05, mdr: 0.05 }), no('Pay it ourselves', { fee: 0.05 })),
    T('i-rebate', 'Ask the card schemes for a volume rebate', 'Our payment volume may be large enough for lower fees. Lawyers and data work cost money first.', o('Negotiate', { c: 0.05, p: 0.6, win: { fee: -0.05 }, lose: {} }), no()),
    T('i-qr', 'No MDR on QR payments for new small shops', 'Free for their first three months. It brings in many merchants, and some leave when the fee starts.', o('Offer it', { c: 0.06, p: 0.65, win: { mrrp: 0.035, brand: 4 }, lose: { mrrp: 0.004, brand: 2 } }), no())],
  ecommerce: [T('i-sale', 'Join the annual mega sale', 'Enormous traffic, painful discounts, busy warehouse.', o('Go all in', { c: 0.15, p: 0.65, win: { gain: 0.34, brand: 4 }, lose: { gain: 0.05, rep: -2 } }), o('A few items', { gain: 0.03, brand: 1 }), no()), T('i-return', 'Free returns for everybody', 'Customers love it. So do serial returners.', o('Offer it', { c: 0.06, rep: 3, mrrp: 0.012 }), no())],
  manufacturing: [T('i-mach', 'A key machine is failing', 'Repair now, or run it until it stops.', o('Replace it', { c: 0.2, prod: 7, mrrp: 0.01 }), o('Repair it', { c: 0.07, prod: 1 }), no('Keep running', { p: 0.4, win: {}, lose: { c: 0.3, rep: -4 } })), T('i-raw', 'Lock in raw material prices', 'Prices look likely to rise. A bulk order now would protect us.', o('Buy in bulk', { c: 0.1, p: 0.65, win: { gain: 0.22 }, lose: { gain: 0.05 } }), no())],
  healthcare: [T('i-equip', 'New diagnostic equipment', 'Better results and shorter waiting time.', o('Buy it', { c: 0.24, rep: 5, mrrp: 0.025 }), no()), T('i-wait', 'Waiting time complaints', 'Patients wait 70 minutes on average.', o('Extend opening hours', { c: 0.05, rep: 4 }), no('It is the same everywhere', { rep: -4 }))],
  construction: [T('i-safe', 'Safety inspector found loose scaffolding', 'Stopping for two days is costly. Not stopping could be worse.', o('Stop and fix', { c: 0.06, rep: 1 }), no('Fix it while working', { p: 0.7, win: {}, lose: { c: 0.3, rep: -8, morale: -6 } })), T('i-land', 'Buy a plot of land early', 'It is cheap today because the metro line is not confirmed.', o('Buy it', { c: 0.3, p: 0.6, win: { gain: 0.7 }, lose: { gain: 0.15 } }), no())],
  hospitality: [T('i-star', 'A well-known critic booked a table', 'We could prepare specially, or trust the kitchen.', o('Prepare specially', { c: 0.03, p: 0.75, win: { rep: 6, brand: 4 }, lose: { rep: -2 } }), no('Treat them like anyone', { p: 0.5, win: { rep: 4 }, lose: { rep: -4 } })), T('i-season', 'Low season promotion', 'Empty rooms earn nothing. A promotion fills some of them.', o('Run it', { c: 0.05, p: 0.7, win: { gain: 0.14, brand: 2 }, lose: { gain: 0.02 } }), no())],
  logistics: [T('i-fuel', 'Fuel prices are climbing', 'We can fix the price for six months or ride it out.', o('Fix the price', { c: 0.05 }), no('Ride it out', { p: 0.45, win: {}, lose: { c: 0.16 } })), T('i-ev', 'Replace ten vans with electric ones', 'Expensive now, cheaper every month after.', o('Replace them', { c: 0.22, mrrp: 0.022, rep: 3 }), no())],
  media: [T('i-hit', 'Fund a wild creative idea', 'The studio is excited. Finance is not.', o('Fund it', { c: 0.3, p: 0.42, win: { gain: 0.75, brand: 9 }, lose: { morale: -2 } }), no('Play it safe', { mdept: -3 })), T('i-leak', 'A trailer leaked early', 'Fans are talking. We can embrace it or remove it.', o('Embrace it', { p: 0.7, win: { brand: 6 }, lose: { rep: -2 } }), no('Take it down', { brand: -1 }))],
  education: [T('i-accr', 'Apply for accreditation', 'Slow and paper-heavy, but schools ask for it.', o('Apply', { c: 0.07, rep: 5, mrrp: 0.01 }), no()), T('i-schol', 'Offer ten scholarships', 'Good students, good press, less income.', o('Offer them', { c: 0.04, rep: 3, brand: 3 }), no())],
};

// The same proposals in the words of a payment company. mdr and fee are in percentage points.
export const PAY_TEXT = {
  price: T('price', 'Raise our MDR by 0.1 points', 'We would keep more of every payment, but some merchants will move to a cheaper processor.', o('Raise it by 0.1', { mdr: 0.1 }), o('Lower it by 0.1 to win volume', { mdr: -0.1 }), no('Keep the MDR')),
  discount: T('discount', '{client} wants a lower MDR', 'They process a lot of payments with us and have a cheaper offer from {rival}.', o('Give them the lower rate', { mrrp: -0.008 }), no('Hold the rate', { p: 0.55, win: {}, lose: { mrrp: -0.045 } })),
  collect: T('collect', 'Recover chargeback losses', 'Merchants owe us for disputed payments older than 60 days. A firm push brings most of it back but annoys some.', o('Push firmly', { gain: 0.14, rep: -1 }), o('Polite reminders', { gain: 0.07 }), no('Write it off', { c: 0.01 })),
  crm: T('crm', 'New merchant management tool', 'We lose merchant leads in spreadsheets. This tool fixes that.', o('Buy it', { c: 0.06, mrrp: 0.015 }), no()),
};

export const CRISES = {
  breach: T('breach', 'Security breach in progress', 'Someone is inside our systems. Every hour counts.', o('Shut down and clean everything', { c: 0.16, secu: 18, rep: -2 }), o('Contain it quietly', { c: 0.05, secu: 6, p: 0.5, win: {}, lose: { rep: -9, mrrp: -0.03 } })),
  outage: T('outage', 'Major system outage', 'Customers cannot use our {product}. The team has two ways to fix it.', o('Emergency replacement', { c: 0.1, infra: 14, rep: -1 }), o('Restart and hope', { p: 0.5, win: { rep: -1 }, lose: { rep: -5, mrrp: -0.015 } })),
};
