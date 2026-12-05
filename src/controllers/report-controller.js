const reportFacade = require('../services/report-facade');

module.exports = {
  people: async (req, res) => {
    const { pdf, generatedAt } = await reportFacade.generate({
      token: req.get('authorization').replace(/^Bearer\s+/i, ''),
      email: req.account.email
    });
    const date = generatedAt.toISOString().slice(0, 10);
    res.set({
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="reporte_personas_${date}.pdf"`,
      'Content-Length': pdf.length
    });
    res.send(pdf);
  }
};
