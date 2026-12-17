const { certificatesCatalog, initialUserCertificates } = require('./certificateData');

let userCertificates = [...initialUserCertificates];
let nextUserCertId = userCertificates.length + 1;

function computeCertificateStatus(expiryDateStr) {
  if (!expiryDateStr) {
    return { status: 'valid', daysLeft: null };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDateStr);
  expiry.setHours(0, 0, 0, 0);

  const diffMs = expiry.getTime() - today.getTime();
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

  if (daysLeft < 0) {
    return { status: 'expired', daysLeft };
  }
  if (daysLeft <= 30) {
    return { status: 'expiring', daysLeft };
  }
  return { status: 'valid', daysLeft };
}

function enrichUserCertificate(cert) {
  const { status, daysLeft } = computeCertificateStatus(cert.expiryDate);
  return { ...cert, status, daysLeft };
}

exports.getCertificates = (req, res) => {
  res.json({ certificates: certificatesCatalog });
};

exports.searchCertificates = (req, res) => {
  const query = (req.query.q || '').trim().toLowerCase();
  const category = (req.query.category || '').trim().toLowerCase();

  const results = certificatesCatalog.filter((cert) => {
    const matchesQuery =
      !query ||
      cert.name.toLowerCase().includes(query) ||
      cert.category.toLowerCase().includes(query) ||
      cert.requiredDocs.some((doc) => doc.toLowerCase().includes(query));

    const matchesCategory =
      !category || category === 'all' || cert.category.toLowerCase() === category;

    return matchesQuery && matchesCategory;
  });

  res.json({ certificates: results });
};

exports.getCertificateById = (req, res) => {
  const id = Number(req.params.id);
  const cert = certificatesCatalog.find((c) => c.id === id);
  if (!cert) {
    return res.status(404).json({ error: 'Certificate not found' });
  }
  res.json({ certificate: cert });
};

exports.getUserCertificates = (req, res) => {
  const enriched = userCertificates.map(enrichUserCertificate);
  res.json({ userCertificates: enriched });
};

exports.getExpiringCertificates = (req, res) => {
  const expiring = userCertificates
    .map(enrichUserCertificate)
    .filter((cert) => cert.status === 'expiring' || cert.status === 'expired');
  res.json({ expiringCertificates: expiring });
};

exports.addUserCertificate = (req, res) => {
  const { name, certificateNumber, issueDate, expiryDate } = req.body || {};

  if (!name || !certificateNumber || !issueDate || !expiryDate) {
    return res.status(400).json({
      error: 'name, certificateNumber, issueDate, and expiryDate are required'
    });
  }

  const newCert = {
    id: nextUserCertId++,
    name: String(name).trim(),
    certificateNumber: String(certificateNumber).trim(),
    issueDate,
    expiryDate
  };

  userCertificates.push(newCert);
  res.status(201).json({ userCertificate: enrichUserCertificate(newCert) });
};

exports.deleteUserCertificate = (req, res) => {
  const id = Number(req.params.id);
  const index = userCertificates.findIndex((c) => c.id === id);
  if (index === -1) {
    return res.status(404).json({ error: 'User certificate not found' });
  }
  userCertificates.splice(index, 1);
  res.json({ message: 'Certificate removed' });
};
