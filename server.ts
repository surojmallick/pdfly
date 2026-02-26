import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";
import { PDFDocument } from "pdf-lib";
import path from "path";
import fs from "fs";
import { execSync } from "child_process";

const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Helper to check if a command exists
  const commandExists = (cmd: string) => {
    try {
      execSync(`which ${cmd}`);
      return true;
    } catch (e) {
      return false;
    }
  };

  const hasQpdf = commandExists("qpdf");
  const hasGs = commandExists("gs");

  // API routes
  app.post("/api/pdf/compress", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      const quality = req.query.quality ? parseInt(req.query.quality as string) : 50;
      
      const inputPath = path.join("/tmp", `input_${Date.now()}.pdf`);
      const outputPath = path.join("/tmp", `output_${Date.now()}.pdf`);
      fs.writeFileSync(inputPath, req.file.buffer);

      if (hasGs) {
        // Ghostscript compression
        // screen = 72dpi, ebook = 150dpi, printer = 300dpi, prepress = 300dpi (color preserving)
        let settings = "/screen";
        if (quality > 75) settings = "/prepress";
        else if (quality > 50) settings = "/printer";
        else if (quality > 25) settings = "/ebook";

        execSync(`gs -sDEVICE=pdfwrite -dCompatibilityLevel=1.4 -dPDFSETTINGS=${settings} -dNOPAUSE -dQUIET -dBATCH -sOutputFile=${outputPath} ${inputPath}`);
        const result = fs.readFileSync(outputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);
      } else if (hasQpdf) {
        // Qpdf compression
        execSync(`qpdf --compress-streams=y --object-streams=generate ${inputPath} ${outputPath}`);
        const result = fs.readFileSync(outputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);
      } else {
        // Fallback to pdf-lib
        const pdfDoc = await PDFDocument.load(req.file.buffer);
        const compressedPdfBytes = await pdfDoc.save({ useObjectStreams: true });
        res.setHeader("Content-Type", "application/pdf");
        res.send(Buffer.from(compressedPdfBytes));
      }

      // Cleanup
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    } catch (error) {
      console.error("Compression error:", error);
      res.status(500).json({ error: "Failed to compress PDF" });
    }
  });

  app.post("/api/pdf/grayscale", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      
      const inputPath = path.join("/tmp", `input_${Date.now()}.pdf`);
      const outputPath = path.join("/tmp", `output_${Date.now()}.pdf`);
      fs.writeFileSync(inputPath, req.file.buffer);

      if (hasGs) {
        execSync(`gs -sDEVICE=pdfwrite -sColorConversionStrategy=Gray -dProcessColorModel=/DeviceGray -dNOPAUSE -dQUIET -dBATCH -sOutputFile=${outputPath} ${inputPath}`);
        const result = fs.readFileSync(outputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);
      } else {
        // Fallback to client-side or error
        res.status(501).json({ error: "Server-side grayscale not supported (Ghostscript missing)" });
      }

      // Cleanup
      if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
      if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    } catch (error) {
      console.error("Grayscale error:", error);
      res.status(500).json({ error: "Failed to grayscale PDF" });
    }
  });

  app.post("/api/pdf/protect", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      const { password } = req.body;
      
      if (hasQpdf && password) {
        const inputPath = path.join("/tmp", `input_${Date.now()}.pdf`);
        const outputPath = path.join("/tmp", `output_${Date.now()}.pdf`);
        fs.writeFileSync(inputPath, req.file.buffer);

        execSync(`qpdf --encrypt ${password} ${password} 256 -- ${inputPath} ${outputPath}`);
        const result = fs.readFileSync(outputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);

        // Cleanup
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      } else {
        // Fallback to original
        res.setHeader("Content-Type", "application/pdf");
        res.send(req.file.buffer);
      }
    } catch (error) {
      console.error("Protection error:", error);
      res.status(500).json({ error: "Failed to protect PDF" });
    }
  });

  app.post("/api/pdf/unlock", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      const { password } = req.body;
      
      if (hasQpdf && password) {
        const inputPath = path.join("/tmp", `input_${Date.now()}.pdf`);
        const outputPath = path.join("/tmp", `output_${Date.now()}.pdf`);
        fs.writeFileSync(inputPath, req.file.buffer);

        execSync(`qpdf --password=${password} --decrypt ${inputPath} ${outputPath}`);
        const result = fs.readFileSync(outputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);

        // Cleanup
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
      } else {
        res.status(400).json({ error: "Password required or qpdf missing" });
      }
    } catch (error) {
      console.error("Unlock error:", error);
      res.status(500).json({ error: "Failed to unlock PDF. Check password." });
    }
  });

  app.post("/api/pdf/repair", upload.single("file"), async (req, res) => {
    try {
      if (!req.file) return res.status(400).json({ error: "No file uploaded" });
      
      if (hasQpdf) {
        const inputPath = path.join("/tmp", `input_${Date.now()}.pdf`);
        const outputPath = path.join("/tmp", `output_${Date.now()}.pdf`);
        fs.writeFileSync(inputPath, req.file.buffer);

        execSync(`qpdf --replace-input --relinearize ${inputPath}`);
        const result = fs.readFileSync(inputPath);
        res.setHeader("Content-Type", "application/pdf");
        res.send(result);

        // Cleanup
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
      } else {
        res.status(501).json({ error: "qpdf missing" });
      }
    } catch (error) {
      console.error("Repair error:", error);
      res.status(500).json({ error: "Failed to repair PDF" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
    app.get("*", (req, res) => {
      res.sendFile(path.resolve("dist/index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
