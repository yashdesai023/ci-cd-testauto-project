const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

const sourceDir = path.join(__dirname, '../Documentation');
const outputDir = path.join(__dirname, '../Documentation/Excel');

if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Colors
const BLUE_HEADER = 'FF003366';
const WHITE = 'FFFFFFFF';
const LIGHT_GRAY = 'FFF2F2F2';

async function generateExcel() {
    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.md'));

    for (const file of files) {
        console.log(`Processing Excel: ${file}`);
        const content = fs.readFileSync(path.join(sourceDir, file), 'utf-8');
        const lines = content.split('\n');

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Documentation');

        // Set default column widths
        worksheet.getColumn(1).width = 5;  // Indent
        worksheet.getColumn(2).width = 15; // Label/Key
        worksheet.getColumn(3).width = 80; // Content
        worksheet.getColumn(4).width = 20;

        let currentRow = 1;

        // Custom Header Block (Replicating the Image Logic)
        // We will Hardcode the top header look based on the file content

        // Logo/Title Row
        worksheet.mergeCells(`A${currentRow}:C${currentRow}`);
        const titleCell = worksheet.getCell(`A${currentRow}`);
        titleCell.value = "PROJECT: CI/CD Pipeline for Playwright Automation";
        titleCell.font = { size: 16, bold: true, color: { argb: WHITE } };
        titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BLUE_HEADER } };
        titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
        worksheet.getRow(currentRow).height = 30;
        currentRow++;

        // Metadata Row
        worksheet.mergeCells(`A${currentRow}:C${currentRow}`);
        const metaCell = worksheet.getCell(`A${currentRow}`);
        metaCell.value = `Author: Yash Desai  |  Date: 2026-01-10  |  Document: ${file.replace('.md', '')}`;
        metaCell.font = { size: 10, italic: true };
        metaCell.alignment = { vertical: 'middle', horizontal: 'right' };
        currentRow += 2; // Add some spacing

        let insideCodeBlock = false;
        let codeBuffer = '';

        for (let i = 0; i < lines.length; i++) {
            let line = lines[i].trim();

            // Skip the raw markdown table header lines we wrote in MD, as we made a nicer Excel Header above
            if (line.startsWith('| **Project Name**') || line.startsWith('| :---') || line.startsWith('| **Author**') || line.startsWith('| **Date**') || line.startsWith('| **Document**')) {
                continue;
            }
            if (line === '---') continue;

            // Manual Markdown Parsing

            // Headers
            if (line.startsWith('# ')) {
                currentRow++;
                worksheet.mergeCells(`A${currentRow}:C${currentRow}`);
                const cell = worksheet.getCell(`A${currentRow}`);
                cell.value = line.replace('# ', '').toUpperCase();
                cell.font = { size: 14, bold: true, color: { argb: BLUE_HEADER } };
                cell.border = { bottom: { style: 'medium', color: { argb: BLUE_HEADER } } };
                currentRow++;
            }
            else if (line.startsWith('## ')) {
                currentRow++;
                worksheet.mergeCells(`A${currentRow}:C${currentRow}`);
                const cell = worksheet.getCell(`A${currentRow}`);
                cell.value = line.replace('## ', '');
                cell.font = { size: 12, bold: true, color: { argb: 'FF004080' } };
                currentRow++;
            }
            else if (line.startsWith('### ')) {
                currentRow++;
                const cell = worksheet.getCell(`B${currentRow}`);
                cell.value = line.replace('### ', '');
                cell.font = { size: 11, bold: true };
                currentRow++;
            }
            // Code Blocks
            else if (line.startsWith('```')) {
                if (insideCodeBlock) {
                    // End of block
                    worksheet.mergeCells(`B${currentRow}:C${currentRow}`);
                    const cell = worksheet.getCell(`B${currentRow}`);
                    cell.value = codeBuffer;
                    cell.font = { name: 'Courier New' };
                    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
                    cell.alignment = { wrapText: true };
                    codeBuffer = '';
                    insideCodeBlock = false;
                    currentRow++;
                } else {
                    insideCodeBlock = true;
                }
            }
            else if (insideCodeBlock) {
                codeBuffer += line + '\n';
            }
            // Tables (Simple Pipe Recognition)
            else if (line.startsWith('|')) {
                // Determine if header or row
                const cols = line.split('|').filter(c => c.length > 0).map(c => c.trim());
                if (line.includes('---')) continue; // Skip separator

                let colIndex = 2; // Start at B
                cols.forEach(colText => {
                    const cell = worksheet.getCell(currentRow, colIndex);
                    cell.value = colText.replace(/\*\*/g, ''); // Remove Markdown bold
                    cell.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };

                    // Simple heuristic: If previous line was not a table, assume this is a Header
                    // (But here we are processing line by line, so hard to know. We'll simply check if it looks bold in MD)
                    // Better: Check if row 1 of the block.
                    // Doing simple: If text contains **, bold it.

                    if (lines[i - 1].trim() === '' || !lines[i - 1].trim().startsWith('|')) {
                        // Likely a header
                        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFCCD9FF' } }; // Light blue
                        cell.font = { bold: true };
                    }

                    colIndex++;
                });
                currentRow++;
            }
            // Lists
            else if (line.startsWith('* ') || line.startsWith('- ')) {
                const cell = worksheet.getCell(`B${currentRow}`);
                cell.value = '•';
                cell.alignment = { horizontal: 'right' };

                const contentCell = worksheet.getCell(`C${currentRow}`);
                contentCell.value = line.replace(/^[*|-]\s+/, '').replace(/\*\*(.*?)\*\*/g, '$1');
                contentCell.alignment = { wrapText: true };
                currentRow++;
            }
            // Normal Text
            else if (line.length > 0) {
                const cell = worksheet.getCell(`B${currentRow}`);
                // Try to merge B and C for long text
                worksheet.mergeCells(`B${currentRow}:C${currentRow}`);
                const merged = worksheet.getCell(`B${currentRow}`);
                merged.value = line.replace(/\*\*(.*?)\*\*/g, '$1');
                merged.alignment = { wrapText: true };
                currentRow++;
            }
        }

        await workbook.xlsx.writeFile(path.join(outputDir, file.replace('.md', '.xlsx')));
    }

    console.log('Excel Generation Complete.');
}

generateExcel();
