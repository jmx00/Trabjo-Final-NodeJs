const personalClient = require('./personal-client');
const pdfGenerator = require('./pdf-generator');

class ReportFacade {
  async generate({ token, email }) {
    const people = await personalClient.getPeople(token);
    const pdf = await pdfGenerator.generatePdf({ people, email });
    return { pdf, generatedAt: new Date() };
  }
}

module.exports = new ReportFacade();
