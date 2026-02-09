const fs = require('fs');
const path = require('path');
const puppeteer = require('puppeteer');
const MarkdownIt = require('markdown-it');

const md = new MarkdownIt({ html: true });
const sourceDir = path.join(__dirname, '../Documentation');
const outputDir = path.join(__dirname, '../Documentation/PDF');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Custom CSS for the PDF
const cssStyles = `
<style>
    body {
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        color: #333;
        line-height: 1.6;
        margin: 40px;
        font-size: 12pt;
    }
    h1 {
        color: #003366; /* Dark Blue */
        border-bottom: 2px solid #003366;
        padding-bottom: 10px;
        margin-top: 30px;
    }
    h2, h3 {
        color: #004080;
        margin-top: 25px;
    }
    table {
        border-collapse: collapse;
        width: 100%;
        margin: 20px 0;
    }
    th, td {
        border: 1px solid #ddd;
        padding: 12px;
        text-align: left;
    }
    th {
        background-color: #003366;
        color: white;
        font-weight: bold;
    }
    tr:nth-child(even) {
        background-color: #f2f2f2;
    }
    code {
        background-color: #f4f4f4;
        padding: 2px 5px;
        border-radius: 3px;
        font-family: 'Courier New', Courier, monospace;
    }
    pre {
        background-color: #f4f4f4;
        padding: 15px;
        border-left: 5px solid #003366;
        overflow-x: auto;
    }
    blockquote {
        border-left: 5px solid #0056b3;
        margin: 0;
        padding-left: 15px;
        color: #555;
        background-color: #eef6ff;
        padding: 10px;
    }
    /* Header Table Specifics (The one at the top of docs) */
    table:first-of-type th {
        width: 30%;
    }
</style>
`;

async function generatePDF() {
    const browser = await puppeteer.launch({ headless: 'new' });
    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.md'));

    for (const file of files) {
        console.log(`Processing PDF: ${file}`);
        const content = fs.readFileSync(path.join(sourceDir, file), 'utf-8');
        const htmlContent = md.render(content);

        const fullHtml = `
            <!DOCTYPE html>
            <html>
            <head>
                <meta charset="UTF-8">
                <title>${file.replace('.md', '')}</title>
                ${cssStyles}
            </head>
            <body>
                ${htmlContent}
            </body>
            </html>
        `;

        const page = await browser.newPage();
        await page.setContent(fullHtml, { waitUntil: 'networkidle0' });
        await page.pdf({
            path: path.join(outputDir, file.replace('.md', '.pdf')),
            format: 'A4',
            printBackground: true,
            margin: {
                top: '20mm',
                bottom: '20mm',
                left: '20mm',
                right: '20mm'
            }
        });
        await page.close();
    }

    await browser.close();
    console.log('PDF Generation Complete.');
}

generatePDF();
