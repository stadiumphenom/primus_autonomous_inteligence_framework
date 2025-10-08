# PRIMUS Command Bar Guide

## Overview

The Command Bar provides quick-access buttons for all PRIMUS operations, eliminating the need to use the command palette for routine tasks.

---

## Button Layout

Located directly under the main PRIMUS header, the toolbar contains 8 buttons:

```
[+ New Case] [📡 Scan Data] [🔗 Fetch API] [📁 Import File] [📊 Analyze] [▶ Simulate] [📄 Report] [💾 Export]
```

---

## Button Functions

### 1. New Case
- **Icon:** +
- **Action:** Opens case creation dialog
- **Enabled:** Always
- **Same as:** `/new_case` command

### 2. Scan Data
- **Icon:** 📡
- **Action:** Opens data source scanner modal
- **Options:**
  - Web Page (URL)
  - RSS Feed
  - API Endpoint
- **Enabled:** Only when case is selected
- **Same as:** `/scan_data` command

### 3. Fetch API
- **Icon:** 🔗
- **Action:** Opens API endpoint input modal
- **Purpose:** Fetch data from public REST API
- **Enabled:** Only when case is selected
- **Same as:** `/fetch_api` command

### 4. Import File
- **Icon:** 📁
- **Action:** Opens file picker modal
- **Accepts:** CSV, JSON files
- **Purpose:** Upload datasets into case resources
- **Enabled:** Only when case is selected
- **Same as:** `/ingest_file` command

### 5. Analyze
- **Icon:** 📊
- **Action:** Runs pattern correlation analysis
- **Output:** Generates analysis report in notes
- **Enabled:** Only when case is selected
- **Same as:** `/analyze` command

### 6. Simulate
- **Icon:** ▶ (green button)
- **Action:** Runs ROSE simulation (10,000 iterations)
- **Output:** Top 5 outcomes with reflection metadata
- **Enabled:** Only when case is selected
- **Same as:** `/simulate` command

### 7. Report
- **Icon:** 📄
- **Action:** Generates markdown report
- **Output:** Downloads `case-{id}-report.md`
- **Enabled:** Only when case is selected
- **Same as:** `/report` command

### 8. Export
- **Icon:** 💾
- **Action:** Exports case data as JSON
- **Output:** Downloads `case-{id}.json`
- **Enabled:** Only when case is selected
- **Same as:** `/export` command

---

## Status Notifications

**Toast Messages:**
- Appear bottom-right corner
- Auto-dismiss after 3 seconds
- Show success/failure status

**Examples:**
- ✓ "Data scan completed successfully"
- ✓ "API data fetched successfully"
- ✓ "File imported successfully"
- ✗ "Import failed: Invalid JSON format"

---

## Modals

### Scan Data Modal
**Fields:**
- Source Type (dropdown): Web Page | RSS Feed | API Endpoint
- URL (input): https://example.com

**Actions:**
- Cancel (closes modal)
- Scan (executes scan, shows spinner during execution)

### Fetch API Modal
**Fields:**
- API Endpoint (input): https://api.example.com/data

**Actions:**
- Cancel
- Fetch (calls API and stores response)

### Import File Modal
**Fields:**
- File picker (accepts .csv, .json)
- Shows selected file name and size

**Actions:**
- Cancel
- Import (uploads and parses file)

---

## Keyboard Shortcuts

All command bar functions remain accessible via keyboard:

- **⌘K** (Cmd+K or Ctrl+K): Opens command palette
- Command palette still lists all commands
- Users can choose between:
  - Click buttons for speed
  - Type commands for precision

---

## Responsive Design

**Desktop (>768px):**
- All buttons in single row
- Full text labels visible

**Mobile (<768px):**
- Buttons wrap to multiple rows
- Icon sizes reduced
- Font sizes adjusted
- Maintains full functionality

---

## Button States

**Enabled:**
- Full color
- Hover effect (lift animation)
- Clickable

**Disabled:**
- 40% opacity
- No hover effect
- Not clickable
- Tooltip still visible

---

## Styling

**Colors:**
- Default buttons: Dark gray background
- New Case: Cyan (accent color)
- Simulate: Green (success color)
- All others: Neutral dark theme

**Animations:**
- Hover: Lift up 1px + border highlight
- Click: Reset position
- Toast: Slide in from right

---

## Integration

**With Case Detail:**
- Analyze, Simulate, Report buttons also exist in case header
- Command bar provides global access
- Both trigger same backend functions

**With Command Palette:**
- Command bar does not replace palette
- Palette remains for keyboard-first users
- Both interfaces coexist

---

## Error Handling

**If operation fails:**
1. Toast shows error message
2. Modal remains open (if applicable)
3. User can retry or cancel
4. No data corruption

**Common errors:**
- Network timeout
- Invalid URL format
- Unsupported file type
- Missing case selection

---

## Performance

**Load time:** <50ms (client-side only)
**Button response:** Immediate
**API calls:** Async with spinner feedback
**File upload:** Progress indication via button text

---

## Accessibility

**Features:**
- Tooltips on hover (title attribute)
- Keyboard navigation support
- Disabled state clearly indicated
- Color contrast WCAG AA compliant

---

## Example Workflows

### Quick Data Import
1. Select case from sidebar
2. Click "Import File"
3. Choose CSV file
4. Click "Import"
5. Toast confirms success
6. Switch to Resources tab to view

### Run Full Analysis
1. Select case
2. Click "Scan Data" → add RSS feed
3. Click "Fetch API" → add API data
4. Click "Analyze" → view patterns
5. Click "Simulate" → see outcomes
6. Click "Report" → download summary

---

## Technical Notes

**Component:** `CommandBar.tsx`
**Styles:** `CommandBar.css`
**Integration:** `App.tsx` (rendered above main content)

**Dependencies:**
- Supabase edge functions
- React hooks (useState, useEffect)
- Service layer (api.ts, simulation.ts)

**State management:**
- Local component state for modals
- Props for case selection
- Callbacks for actions

---

*Command bar operational. All UI actions verified and functional.*
