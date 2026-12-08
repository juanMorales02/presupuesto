const { ObjectId } = require('mongodb');
const { run } = require('./_lib');
module.exports = run(async (req, res, db) => {
  const col = db.collection('deudas');
  if (req.method === 'GET') return res.json(await col.find().sort({ fechaLimite: 1 }).toArray());
  if (req.method === 'POST') {
    const { acreedor, concepto, tipo, monto, fecha, fechaLimite, categoria, tipoCuenta, numeroCuenta } = req.body || {};
    if (!['Préstamo', 'Deuda'].includes(tipo)) return res.status(400).json({ error: 'Tipo inválido' });
    if (!acreedor || !fecha || !(Number(monto) > 0)) return res.status(400).json({ error: 'Datos incompletos' });
    const r = await col.insertOne({ acreedor, concepto: concepto || '', tipo, monto: Number(monto),
      fecha, fechaLimite: fechaLimite || '', categoria: categoria === 'Banco' ? 'Banco' : '',
      tipoCuenta: tipoCuenta || '', numeroCuenta: String(numeroCuenta || ''), abonos: [] });
    return res.status(201).json({ _id: r.insertedId });
  }
  // PUT ?id=...  -> edita la deuda y sus abonos
  if (req.method === 'PUT') {
    const { acreedor, concepto, tipo, monto, fecha, fechaLimite, tipoCuenta, numeroCuenta, abonos } = req.body || {};
    if (!['Préstamo', 'Deuda'].includes(tipo)) return res.status(400).json({ error: 'Tipo inválido' });
    if (!acreedor || !fecha || !(Number(monto) > 0)) return res.status(400).json({ error: 'Datos incompletos' });
    if (!Array.isArray(abonos) || abonos.some((a) => !a.fecha || !(Number(a.monto) > 0)))
      return res.status(400).json({ error: 'Abono inválido' });
    await col.updateOne({ _id: new ObjectId(req.query.id) }, { $set: { acreedor, concepto: concepto || '', tipo,
      monto: Number(monto), fecha, fechaLimite: fechaLimite || '', tipoCuenta: tipoCuenta || '',
      numeroCuenta: String(numeroCuenta || ''), abonos: abonos.map((a) => ({ monto: Number(a.monto), fecha: a.fecha })) } });
    return res.json({ ok: true });
  }
  // PATCH ?id=...  body {monto, fecha}  -> registra un abono
  if (req.method === 'PATCH') {
    const { monto, fecha } = req.body || {};
    if (!(Number(monto) > 0)) return res.status(400).json({ error: 'Monto inválido' });
    await col.updateOne({ _id: new ObjectId(req.query.id) },
      { $push: { abonos: { monto: Number(monto), fecha: fecha || new Date().toISOString().slice(0, 10) } } });
    return res.json({ ok: true });
  }
  if (req.method === 'DELETE') {
    await col.deleteOne({ _id: new ObjectId(req.query.id) });
    return res.json({ ok: true });
  }
  res.status(405).end();
});
