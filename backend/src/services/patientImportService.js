/**
 * Patient entry and CSV import - patients added by the clinic become leads
 * with source "practo"
 */
const { Lead, Treatment } = require('../models');
const { AppError } = require('../middlewares/errorHandler.middleware');

const MAX_ROWS = 2000;

// Accepted column headings, compared without spaces, case or punctuation
const COLUMNS = {
  name: ['name', 'patientname', 'fullname'],
  phone: ['phone', 'phonenumber', 'mobile', 'mobilenumber', 'contactnumber', 'contact'],
  treatment: ['treatment', 'treatmentinterest'],
  date: ['date', 'visitdate', 'appointmentdate'],
  notes: ['notes', 'note', 'remarks']
};

/** Split CSV text into rows of cells (quoted cells may hold commas and newlines) */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  const src = text.replace(/^\uFEFF/, '');

  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (src[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); rows.push(row);
      row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows;
}

/** Accepts YYYY-MM-DD or DD/MM/YYYY (also with "-"); returns null when invalid */
function parseDate(value) {
  let m = value.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  let parts = m && [m[1], m[2], m[3]];
  if (!parts) {
    m = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    parts = m && [m[3], m[2], m[1]];
  }
  if (!parts) return null;
  const [y, mo, d] = parts.map(Number);
  const date = new Date(Date.UTC(y, mo - 1, d, 12));
  return date.getUTCMonth() === mo - 1 && date.getUTCDate() === d ? date : null;
}

const samePerson = (name, phone) => `${name.toLowerCase()}|${phone.replace(/\D/g, '').slice(-10)}`;

/** Turn one patient's fields into a lead document, or throw a readable reason */
function toLead(patient, treatments) {
  // The CSV export prefixes "+" numbers with an apostrophe
  const clean = (v) => String(v ?? '').trim().replace(/^'(?=[=+\-@])/, '');
  const name = clean(patient.name);
  const phone = clean(patient.phone);
  const treatment = clean(patient.treatment);
  const date = clean(patient.date);
  const notes = clean(patient.notes);
  const digits = phone.replace(/\D/g, '');

  if (!name) throw new Error('name is missing');
  if (name.length > 100) throw new Error('name is longer than 100 characters');
  if (!/^\+?[\d\s()-]+$/.test(phone) || digits.length < 7 || digits.length > 15) {
    throw new Error(phone ? `"${phone}" is not a valid phone number` : 'phone is missing');
  }
  if (notes.length > 1000) throw new Error('notes are longer than 1000 characters');

  const lead = { name, phone, source: 'practo', date: new Date() };
  if (date) {
    lead.date = parseDate(date);
    if (!lead.date) throw new Error(`"${date}" is not a date (use DD/MM/YYYY)`);
  }
  // An unknown treatment name is kept in the notes rather than rejected
  const match = treatment && treatments.get(treatment.toLowerCase());
  if (match) lead.treatmentInterest = match;
  const extra = treatment && !match ? `Treatment: ${treatment}` : '';
  const allNotes = [notes, extra].filter(Boolean).join(' | ').slice(0, 1000);
  if (allNotes) lead.notes = allNotes;
  return lead;
}

async function treatmentsByName() {
  const list = await Treatment.find({}, 'title').lean();
  return new Map(list.map((t) => [t.title.trim().toLowerCase(), t._id]));
}

async function existingPatients() {
  const list = await Lead.find({ source: 'practo' }, 'name phone').lean();
  return new Set(list.map((l) => samePerson(l.name, l.phone)));
}

async function addPatient(patient) {
  let lead;
  try {
    lead = toLead(patient, await treatmentsByName());
  } catch (err) {
    throw new AppError(err.message, 400, 'VALIDATION_ERROR');
  }
  if ((await existingPatients()).has(samePerson(lead.name, lead.phone))) {
    throw new AppError('This patient is already in the list', 409, 'DUPLICATE');
  }
  return Lead.create(lead);
}

async function importPatients(csv) {
  const [header, ...rows] = parseCsv(String(csv || ''));
  const headings = (header || []).map((h) => h.toLowerCase().replace(/[^a-z]/g, ''));
  const at = {};
  for (const [field, names] of Object.entries(COLUMNS)) {
    at[field] = headings.findIndex((h) => names.includes(h));
  }
  if (at.name < 0 || at.phone < 0) {
    throw new AppError('The first row of the CSV must have "Name" and "Phone" columns', 400, 'VALIDATION_ERROR');
  }
  if (rows.length > MAX_ROWS) {
    throw new AppError(`Import at most ${MAX_ROWS} patients at a time`, 400, 'VALIDATION_ERROR');
  }

  const treatments = await treatmentsByName();
  const seen = await existingPatients();
  const leads = [];
  const errors = [];
  let skipped = 0;

  rows.forEach((cells, i) => {
    if (cells.every((c) => !c.trim())) return;
    const patient = Object.fromEntries(Object.entries(at).map(([field, col]) => [field, col < 0 ? '' : cells[col]]));
    try {
      const lead = toLead(patient, treatments);
      const key = samePerson(lead.name, lead.phone);
      if (seen.has(key)) { skipped++; return; }
      seen.add(key);
      leads.push(lead);
    } catch (err) {
      errors.push({ row: i + 2, reason: err.message });
    }
  });

  if (leads.length) await Lead.insertMany(leads);
  return { imported: leads.length, skipped, failed: errors.length, errors: errors.slice(0, 20) };
}

module.exports = { addPatient, importPatients, parseCsv, parseDate };
