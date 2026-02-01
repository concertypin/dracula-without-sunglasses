#!/usr/bin/env tsx

/**
 * Build script for Dracula without Sunglasses theme
 * Reads baseDracula.json and applies custom color overrides
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { parse } from 'jsonc-parser';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Paths
const baseThemePath = path.join(__dirname, '../src/baseDracula.json');
const outputPath = path.join(__dirname, '../themes/Dracula without Sunglasses-color-theme.json');

interface TokenColor {
  scope?: string | string[];
  settings: {
    foreground?: string;
    fontStyle?: string;
  };
  name?: string;
}

interface Theme {
  name?: string;
  colors?: Record<string, string>;
  tokenColors?: TokenColor[];
  [key: string]: any;
}

// Custom color overrides from original Dracula
const overrides: Theme = {
  tokenColors: [
    // Custom comment color - brighter than original Dracula
    {
      scope: "comment",
      settings: {
        foreground: "#8897CA"
      }
    },
    {
      scope: "punctuation.definition.comment",
      settings: {
        foreground: "#8897CA"
      }
    }
  ]
};

/**
 * Merge token color overrides
 * For arrays, we append/replace based on scope matching
 */
function applyTokenColorOverrides(baseTokenColors: TokenColor[], overrideTokenColors: TokenColor[]): TokenColor[] {
  const result: TokenColor[] = [...baseTokenColors];
  const overrideMap = new Map<string, TokenColor['settings']>();

  // Build a map of overrides by scope
  for (const override of overrideTokenColors) {
    const scope = Array.isArray(override.scope) ? override.scope[0] : override.scope;
    if (scope) {
      overrideMap.set(scope, override.settings);
    }
  }

  // Apply overrides - replace existing entries with matching scope
  for (let i = 0; i < result.length; i++) {
    const entry = result[i];
    const scope = Array.isArray(entry.scope) ? entry.scope[0] : entry.scope;

    if (scope && overrideMap.has(scope)) {
      result[i] = {
        ...entry,
        settings: { ...entry.settings, ...overrideMap.get(scope)! }
      };
      overrideMap.delete(scope);
    }
  }

  // Add any remaining overrides (new entries)
  for (const [scope, settings] of overrideMap) {
    result.push({ scope, settings });
  }

  return result;
}

/**
 * Main build function
 */
function build(): void {
  console.log('Building Dracula without Sunglasses theme...');

  // Read base theme
  if (!fs.existsSync(baseThemePath)) {
    console.error(`Error: Base theme not found at ${baseThemePath}`);
    console.error('Please ensure src/baseDracula.json exists.');
    process.exit(1);
  }

  // Read and parse JSON with comments (jsonc)
  const jsonContent = fs.readFileSync(baseThemePath, 'utf-8');
  const baseTheme = parse(jsonContent) as Theme;

  // Apply overrides
  const theme: Theme = { ...baseTheme };

  if (overrides.tokenColors) {
    theme.tokenColors = applyTokenColorOverrides(
      baseTheme.tokenColors || [],
      overrides.tokenColors
    );
  }

  // Ensure output directory exists
  const outputDir = path.dirname(outputPath);
  if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
  }

  // Write output (clean JSON without comments)
  fs.writeFileSync(outputPath, JSON.stringify(theme, null, 4), 'utf-8');

  console.log(`✓ Theme built successfully: ${outputPath}`);
  console.log(`  - Applied ${overrides.tokenColors.length} token color overrides`);
  console.log(`  - Custom comment color: #8897CA`);
}

// Run build
build();
