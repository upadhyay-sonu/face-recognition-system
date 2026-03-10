# Design System - Modern AI SaaS

## Visual Foundation

### Typography
- **Font Family**: System UI Stack (-apple-system, BlinkMacSystemFont, Segoe UI, Roboto)
- **Body**: Regular (400)
- **Headings**: Bold (700)
- **Buttons**: Semibold (600)
- **Labels**: Medium (500)

### Spacing Scale
- `px-4, py-2` - Small elements
- `px-6, py-3` - Standard buttons
- `px-8, py-6` - Card padding
- `gap-4, gap-6` - Content spacing

### Rounded Corners
- `rounded-lg` - Input fields, small components
- `rounded-xl` - Buttons, medium components
- `rounded-2xl` - Cards, large panels
- `rounded-full` - Badges, circular elements

## Color System

### Backgrounds
```
Primary Gradient: from-slate-950 via-slate-900 to-black
- Used for: Page backgrounds
- Creates: Deep, professional atmosphere
```

### Component Colors
```
Glass: bg-white/10 backdrop-blur-xl border-white/20
- Used for: Cards, panels, modals
- Effect: Glassmorphism, translucent

Interactive: Gradient backgrounds
- Primary: from-indigo-500 to-purple-600
- Success: from-emerald-500 to-teal-600
- Warning: from-amber-500 to-orange-600
- Error: from-red-600 to-pink-600
```

### Text Colors
```
Primary: text-white (headings, body)
Secondary: text-slate-300 (subtext)
Tertiary: text-slate-400 (labels)
Muted: text-slate-500 (disabled)
```

### Status Indicators
```
✓ Present: text-emerald-400, border-emerald-500
⏱ Late: text-amber-400, border-amber-500
✗ Absent: text-red-400, border-red-500
Loading: text-cyan-400, border-cyan-500
```

## Component Library

### Buttons

**Primary Button**
```jsx
<button className="bg-gradient-to-r from-indigo-500 to-purple-600 
  hover:from-indigo-600 hover:to-purple-700 text-white font-semibold 
  py-3 px-6 rounded-xl transition-all duration-300 shadow-lg">
  Action
</button>
```

**Secondary Button**
```jsx
<button className="bg-white/10 hover:bg-white/20 border border-white/20 
  text-white font-semibold py-3 px-6 rounded-xl transition-all">
  Secondary
</button>
```

**Danger Button**
```jsx
<button className="bg-gradient-to-r from-red-600 to-pink-600 
  hover:from-red-700 hover:to-pink-700 text-white font-semibold 
  py-3 px-6 rounded-xl shadow-lg">
  Delete
</button>
```

### Cards

**Glass Card**
```jsx
<div className="bg-white/10 backdrop-blur-xl border border-white/20 
  rounded-2xl p-6 shadow-xl hover:shadow-2xl 
  hover:border-white/30 transition-all duration-300">
  {content}
</div>
```

**Stat Card**
```jsx
<div className="bg-white/10 backdrop-blur-xl border border-white/20 
  rounded-2xl p-6 shadow-xl">
  <div className="flex items-start justify-between mb-4">
    <div>
      <p className="text-slate-400 text-sm font-medium">Label</p>
      <p className="text-4xl font-bold text-white">Value</p>
    </div>
    <div className="bg-gradient-to-br from-indigo-500 to-purple-600 
      p-3 rounded-xl">
      <Icon className="text-white" size={24} />
    </div>
  </div>
</div>
```

### Form Elements

**Input Field**
```jsx
<input className="w-full px-4 py-3 bg-white/10 border border-white/20 
  rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500 
  focus:border-transparent text-white placeholder-slate-400 
  transition-all duration-300 backdrop-blur" />
```

**Label**
```jsx
<label className="block text-white font-medium mb-3">
  Field Label
</label>
```

### Badges & Pills

**Status Badge**
```jsx
<span className="inline-flex items-center gap-2 px-3 py-1 rounded-lg 
  text-sm font-semibold bg-emerald-500/20 text-emerald-300">
  <CheckCircle size={16} />
  Present
</span>
```

## Animation Specifications

### Page Transitions
```javascript
initial={{ opacity: 0, y: 20 }}
animate={{ opacity: 1, y: 0 }}
transition={{ duration: 0.6, ease: 'easeOut' }}
```

### Card Stagger
```javascript
containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.1,
    },
  },
}
```

### Hover Effects
```javascript
whileHover={{ scale: 1.05, y: -5 }}
transition={{ duration: 0.2 }}
```

### Tap Effects
```javascript
whileTap={{ scale: 0.98 }}
```

### Continuous Animations
```javascript
animate={{ top: ['0%', '100%'] }}
transition={{ 
  duration: 1.5, 
  repeat: Infinity, 
  ease: 'linear' 
}}
```

### Pulse Effects
```javascript
animate={{ opacity: [0.3, 1, 0.3] }}
transition={{ 
  duration: 2, 
  repeat: Infinity 
}}
```

## Icon System

### Size Scale
- `size={16}` - Badges, inline
- `size={18}` - Small components
- `size={20}` - Standard buttons
- `size={24}` - Card icons
- `size={32}` - Large headers

### Icon Categories

**Navigation Icons**
- LayoutDashboard, Users, BookOpen, Settings, LogOut, Menu, X

**Status Icons**
- CheckCircle (success), XCircle (error), AlertCircle (warning)
- Clock (late), Activity (active)

**Action Icons**
- Camera, Fingerprint, Eye, EyeOff, ArrowRight, ArrowLeft
- Play, Pause, Download, Upload

**Analytics Icons**
- BarChart3, TrendingUp, TrendingDown, PieChart

## Shadows & Elevations

### Shadow Progression
```css
shadow-lg     /* Cards, moderate elevation */
shadow-xl     /* Cards, emphasized */
shadow-2xl    /* Cards, hovered state */
shadow-glow   /* Glow effects */
```

### Glow Effects
```javascript
'glow': '0 0 20px rgba(79, 70, 229, 0.4)',        /* Indigo */
'glow-purple': '0 0 30px rgba(168, 85, 247, 0.4)', /* Purple */
'glow-cyan': '0 0 30px rgba(34, 211, 238, 0.4)',   /* Cyan */
```

## Responsive Breakpoints

### Mobile First
```
Default     < 640px   (sm breakpoint)
sm          ≥ 640px   (sm:)
md          ≥ 768px   (md:)
lg          ≥ 1024px  (lg:)
xl          ≥ 1280px  (xl:)
2xl         ≥ 1536px  (2xl:)
```

### Common Patterns
```jsx
{/* 1 column on mobile, 2 on md, 3 on lg, 4 on xl */}
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
```

## Accessibility

### Color Contrast
- Text on dark: White (WCAG AAA)
- Text on glass: Slate-300+ (WCAG AA)
- Interactive elements: Minimum 3:1 ratio

### Focus States
```jsx
className="focus:outline-none focus:ring-2 focus:ring-indigo-500"
```

### Semantic Structure
- Use `<button>` for clickable elements
- Use `<label>` with inputs
- Use `<nav>` for navigation
- Use `<main>` for main content

## Animation Performance

### Best Practices
1. Use transform & opacity only
2. Hardware accelerate with `will-change: transform`
3. Stagger animations for smoothness
4. Use CSS for simple animations
5. Framer Motion for complex sequences

### Performance Targets
- ≤ 60 FPS on desktop
- ≤ 30 FPS on mobile
- <100ms interaction response

## Component Hierarchy

```
Application
├── Navbar (top navigation)
├── Sidebar (left navigation) [if dashboard]
└── Main Content
    ├── Page Header
    ├── Content Area
    │   ├── Cards
    │   ├── Forms
    │   ├── Tables
    │   └── Charts
    └── Footer (if needed)
```

## Dark Mode Specification

### Palette
- **0**: #000000 (pure black)
- **50**: #f9fafb (near white)
- **900**: #0f172a (dark slate)
- **950**: #030712 (near black)

### Gradient Background
```
from-slate-950 via-slate-900 to-black
Creates seamless dark-to-darker gradient
```

## Micro-interactions

### Button Feedback
- Hover: Scale 1.02, glow effect
- Click: Scale 0.98, instant response
- Loading: Spinner animation

### Input Feedback
- Focus: Border color change, ring-2
- Error: Red border, error message slide-in
- Success: Green checkmark animation

### List Items
- Hover: Background change, slight lift
- Selection: Color change, checkmark appear
- Delete: Slide-out, fade-out animation

---

**Version**: 1.0
**Last Updated**: March 2026
**Framework**: React + Framer Motion + Tailwind CSS
