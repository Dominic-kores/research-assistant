import PDFDocument from "pdfkit";

export function generatePDF(session, res) {
  const doc = new PDFDocument({
    size: "A4",
    margins: {
      top: 55,
      bottom: 55,
      left: 50,
      right: 50,
    },

    info: {
      Title: session.report.title,
      Author: "ResearchHub AI",
    },
  });

  res.setHeader(
    "Content-Type",
    "application/pdf"
  );

  res.setHeader(
    "Content-Disposition",
    `attachment; filename="research-${session.id}.pdf"`
  );

  // Stream generated PDF to the browser
  doc.on("error", (error) => {
    res.destroy(error);
  });

  doc.pipe(res);

  // Report branding
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("#047857")
    .text("RESEARCHHUB AI");

  doc.moveDown(1);

  // Main report title
  doc
    .fontSize(24)
    .fillColor("#0f172a")
    .text(session.report.title);

  doc.moveDown(0.6);

  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#64748b")
    .text(
      `Generated: ${new Date(
        session.generatedAt
      ).toLocaleDateString("en-GB")}`
    )
    .text(
      `Sources: ${session.sourcesConsulted} | Iterations: ${session.iterations}`
    );

  doc.moveDown(1.5);

  // Add each report section
  for (const section of session.report.sections) {
    if (doc.y > 680) doc.addPage();

    doc
      .font("Helvetica-Bold")
      .fontSize(15)
      .fillColor("#047857")
      .text(section.heading);

    doc.moveDown(0.5);

    doc
      .font("Helvetica")
      .fontSize(11)
      .fillColor("#334155")
      .text(
        `${section.content}\nSources: ${section.citations
          .map((id) => `[${id}]`)
          .join(" ")}`,
        { lineGap: 4 }
      );

    // Include individual evidence and citations
    for (const evidence of section.evidence) {
      doc.moveDown(0.6);

      doc
        .font("Helvetica-Bold")
        .fontSize(11)
        .text(evidence.title);

      doc
        .font("Helvetica")
        .text(
          `${evidence.content} [${evidence.citation}]`,
          { lineGap: 3 }
        );
    }

    doc.moveDown(1.3);
  }

  // References section
  if (doc.y > 650) doc.addPage();

  doc
    .font("Helvetica-Bold")
    .fontSize(16)
    .fillColor("#047857")
    .text("References");

  doc.moveDown();

  for (const reference of session.report.references) {
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#334155")
      .text(
        `[${reference.id}] ${reference.title}`
      );

    // Make source links clickable in the PDF
    doc
      .fillColor("#2563eb")
      .text(reference.url, {
        link: reference.url,
        underline: true,
      });

    doc.moveDown(0.7);
  }

  doc.moveDown();

  doc
    .fontSize(9)
    .fillColor("#64748b")
    .text(
      "AI-generated research. Verify important claims against the original sources."
    );

  // Finalize the document
  doc.end();
}