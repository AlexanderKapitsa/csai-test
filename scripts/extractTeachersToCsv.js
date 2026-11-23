// scripts/extractTeachersToCsv.js
// Extract teacher information from MDX files and create CSV files

import fs from 'fs';
import path from 'path';
import { parse } from 'yaml';
import { createObjectCsvWriter as csvWriter } from 'csv-writer';

const departmentsDir = '/home/alex/Development/projects/Karazin/csd-website-astro/Branches/csd-website-astro-cw-165/src/pages/departments';
const teachersDir = '/home/alex/Development/projects/Karazin/csd-website-astro/Branches/csd-website-astro-cw-165/src/pages/teachers';

async function extractTeachersFromMdx(mdxContent, fileName) {
  // Extract YAML frontmatter
  const frontmatterMatch = mdxContent.match(/---\n([\s\S]*?)\n---/);
  if (!frontmatterMatch) {
    console.warn(`No frontmatter found in ${fileName}`);
    return [];
  }

  const frontmatter = frontmatterMatch[1];
  let parsedFrontmatter;
  
  try {
    parsedFrontmatter = parse(frontmatter);
  } catch (error) {
    console.error(`Error parsing frontmatter in ${fileName}:`, error.message);
    return [];
  }

  // Extract gallery section
  if (!parsedFrontmatter.gallery || !Array.isArray(parsedFrontmatter.gallery)) {
    console.warn(`No gallery found or invalid gallery format in ${fileName}`);
    return [];
  }

  // Process gallery items
  const teachers = parsedFrontmatter.gallery.map(item => ({
    department: path.basename(fileName, '.mdx'),
    name: item.name || '',
    position: item.position || '',
    slug: item.slug || '',
    isPublished: item.isPublished || false
  }));

  return teachers;
}

async function getTeacherFromFile(slug, langDir) {
  const teacherFile = path.resolve(langDir, `${slug}.mdx`);
  
  try {
    const content = await fs.promises.readFile(teacherFile, 'utf-8');
    
    // Extract YAML frontmatter
    const frontmatterMatch = content.match(/---\n([\s\S]*?)\n---/);
    if (!frontmatterMatch) {
      console.warn(`No frontmatter found in teacher file ${teacherFile}`);
      return null;
    }

    const frontmatter = frontmatterMatch[1];
    let parsedFrontmatter;
    
    try {
      parsedFrontmatter = parse(frontmatter);
    } catch (error) {
      console.error(`Error parsing frontmatter in teacher file ${teacherFile}:`, error.message);
      return null;
    }

    return {
      name: parsedFrontmatter.name || '',
      position: parsedFrontmatter.position || '',
      isPublished: parsedFrontmatter.isPublished || false
    };
  } catch (error) {
    // Teacher file doesn't exist - this is expected for some teachers
    return null;
  }
}

async function processDepartmentFiles(langDir) {
  const langName = path.basename(langDir);
  const csvWriterInstance = csvWriter({
    path: `/home/alex/Development/projects/Karazin/csd-website-astro/Branches/csd-website-astro-cw-165/scripts/teachers_${langName}.csv`,
    header: [
      { id: 'department', title: 'department' },
      { id: 'name', title: 'name' },
      { id: 'position', title: 'position' },
      { id: 'slug', title: 'slug' },
      { id: 'isPublished', title: 'isPublished' },
      { id: 'related_name', title: 'related_name' },
      { id: 'related_position', title: 'related_position' },
      { id: 'related_isPublished', title: 'related_isPublished' },
      { id: 'name_match', title: 'name_match' },
      { id: 'position_match', title: 'position_match' },
      { id: 'isPublished_match', title: 'isPublished_match' },
      { id: 'overall_match', title: 'overall_match' }
    ]
  });

  const teachers = [];
  
  // Read all MDX files directly in the language directory
  try {
    const files = await fs.promises.readdir(langDir);
    const mdxFiles = files.filter(file => file.endsWith('.mdx'));
    
    for (const file of mdxFiles) {
      const filePath = path.resolve(langDir, file);
      try {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        const extractedTeachers = await extractTeachersFromMdx(content, filePath);
        
        // For each teacher, get the corresponding teacher file data for comparison
        const teachersWithComparison = [];
        for (const teacher of extractedTeachers) {
          const relatedTeacher = await getTeacherFromFile(teacher.slug, teachersDir + '/' + langName);
          
          // Create a new object with both department and teacher data for comparison
          const teacherWithComparison = {
            ...teacher,
            related_name: relatedTeacher ? relatedTeacher.name : '',
            related_position: relatedTeacher ? relatedTeacher.position : '',
            related_isPublished: relatedTeacher ? relatedTeacher.isPublished : false,
            name_match: relatedTeacher ? (teacher.name || '').trim() === (relatedTeacher.name || '').trim() : false,
            position_match: relatedTeacher ? (teacher.position || '').trim() === (relatedTeacher.position || '').trim() : false,
            isPublished_match: relatedTeacher ? teacher.isPublished === relatedTeacher.isPublished : false,
            overall_match: relatedTeacher ? 
              ((teacher.name || '').trim() === (relatedTeacher.name || '').trim() && 
               (teacher.position || '').trim() === (relatedTeacher.position || '').trim() && 
               teacher.isPublished === relatedTeacher.isPublished) : false
          };
          
          teachersWithComparison.push(teacherWithComparison);
        }
        
        teachers.push(...teachersWithComparison);
      } catch (error) {
        console.error(`Error reading file ${filePath}:`, error.message);
      }
    }
  } catch (error) {
    console.error(`Error processing directory ${langDir}:`, error.message);
  }
  
  // Write to CSV
  await csvWriterInstance.writeRecords(teachers);
  console.log(`Processed ${teachers.length} teachers from ${langDir} directory`);
  
  return teachers;
}

async function main() {
  try {
    // Process both language directories
    const ukTeachers = await processDepartmentFiles(departmentsDir + '/uk');
    const enTeachers = await processDepartmentFiles(departmentsDir + '/en');
    
    console.log('Processing complete!');
    console.log(`UK teachers: ${ukTeachers.length}`);
    console.log(`EN teachers: ${enTeachers.length}`);
  } catch (error) {
    console.error('Error in main function:', error);
  }
}

main();