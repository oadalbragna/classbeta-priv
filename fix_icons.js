const fs = require("fs");

const iconNames = ["BarChart3", "ChevronLeft", "Smartphone", "Award", "ClipboardList", "BookOpen", "Star", "FileText", "ShieldCheck", "Settings", "School", "WandIcon", "ToggleRight", "ToggleLeft", "Plus", "X"];

function fixImports(file) {
  if (!fs.existsSync(file)) return;
  let content = fs.readFileSync(file, "utf8");
  
  let missingIcons = [];
  
  for (const icon of iconNames) {
    if (content.includes(`<${icon}`) || content.includes(`{${icon}}`) || content.includes(`icon: <${icon}`)) {
       if (!content.includes(` ${icon},`) && !content.includes(`, ${icon}`) && !content.includes(`{ ${icon} }`)) {
           missingIcons.push(icon);
       }
    }
  }

  if (missingIcons.length > 0) {
    console.log("Missing in", file, ":", missingIcons);
    const importRegex = /import\s+{([^}]+)}\s+from\s+['"]lucide-react['"]/;
    const importMatch = content.match(importRegex);
    if (importMatch) {
        const existingIcons = importMatch[1].split(",").map(s => s.trim());
        const newIcons = [...new Set([...existingIcons, ...missingIcons])].filter(Boolean);
        const newImport = `import { ${newIcons.join(", ")} } from 'lucide-react'`;
        content = content.replace(importMatch[0], newImport);
        fs.writeFileSync(file, content);
        console.log("Fixed lucide icons in", file);
    }
  }
}

const files = [
  "components/PrivateSchoolDashboard.tsx",
  "components/UniversityStudentDashboard.tsx",
  "components/TeacherDashboard.tsx",
  "components/ARMS/TranscriptViewer.tsx",
  "components/UniDashboardAdmin.tsx",
  "components/UniversityControlPanel.tsx"
];

for (const f of files) fixImports(f);
