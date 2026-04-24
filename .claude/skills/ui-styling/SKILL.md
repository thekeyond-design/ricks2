---
name: ui-styling
description: Concrete implementation guidance for shadcn/ui components (Radix UI + Tailwind), Tailwind CSS utilities, and theme customization. Use when adding components, customizing themes, implementing dark mode, building forms with validation, or establishing consistent styling patterns.
argument-hint: "[component or styling task]"
---

# UI Styling Skill

Practical implementation for **shadcn/ui + Tailwind CSS** in Next.js (App Router, TypeScript).

## Setup

```bash
# Initialize shadcn (sets up Tailwind + CSS vars + components.json)
npx shadcn@latest init

# Add components individually
npx shadcn@latest add button card dialog form input table badge
```

## shadcn/ui Component Patterns

### Form with Validation (react-hook-form + Zod)
```tsx
import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

const schema = z.object({
  email: z.string().email("Valid email required"),
  name: z.string().min(2, "Name must be at least 2 characters"),
})

export function ContactForm() {
  const form = useForm({ resolver: zodResolver(schema) })
  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)}>
        <FormField name="email" render={({ field }) => (
          <FormItem>
            <FormLabel>Email</FormLabel>
            <FormControl><Input {...field} /></FormControl>
            <FormMessage />
          </FormItem>
        )} />
        <Button type="submit">Submit</Button>
      </form>
    </Form>
  )
}
```

### Conditional Classes
```tsx
import { cn } from "@/lib/utils"

// cn() merges Tailwind classes safely (handles conflicts)
<div className={cn("base-class", isActive && "active-class", className)} />
```

### Dialog / Modal Pattern
```tsx
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

<Dialog>
  <DialogTrigger asChild>
    <Button>Open</Button>
  </DialogTrigger>
  <DialogContent>
    <DialogHeader>
      <DialogTitle>Title</DialogTitle>
    </DialogHeader>
    {/* content */}
  </DialogContent>
</Dialog>
```

## Tailwind CSS Patterns

### Responsive Breakpoints (mobile-first)
```
sm:  640px+
md:  768px+
lg:  1024px+
xl:  1280px+
2xl: 1536px+

Example: className="text-sm md:text-base lg:text-lg"
```

### CSS Variable Theming
All shadcn colors are CSS variables — customize in `globals.css`:
```css
:root {
  --background: 0 0% 100%;
  --foreground: 222.2 84% 4.9%;
  --primary: 221.2 83.2% 53.3%;
  --primary-foreground: 210 40% 98%;
  --muted: 210 40% 96.1%;
  --muted-foreground: 215.4 16.3% 46.9%;
  --border: 214.3 31.8% 91.4%;
  --radius: 0.5rem;
}
```

### Dark Mode
```tsx
// Install: npm install next-themes
// Wrap in ThemeProvider in layout.tsx
import { ThemeProvider } from "next-themes"
<ThemeProvider attribute="class" defaultTheme="system" enableSystem>
  {children}
</ThemeProvider>

// Toggle button
import { useTheme } from "next-themes"
const { theme, setTheme } = useTheme()
```

### Common Utility Patterns
```
Layout:     flex items-center justify-between gap-4
            grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6
Card:       rounded-lg border bg-card p-6 shadow-sm
Button:     inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium
Text:       text-sm text-muted-foreground leading-relaxed
Input:      w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2
```

## Accessibility Rules
- Use shadcn's Dialog/Sheet/Popover — they handle focus trapping automatically
- Never remove focus outlines; customize with `ring` utilities instead
- Form fields: always use `<label>` or `aria-label`, never placeholder-only
- Icon buttons: always add `aria-label` and `title`

## Key shadcn Components for This Project
| Component | Use Case |
|-----------|----------|
| `Card` | Dashboard widgets, summaries |
| `Table` | Transaction lists, reports |
| `Dialog` | Confirmation, document preview |
| `Sheet` | Mobile side panels |
| `Form` + `Input` | Data entry, client intake |
| `Badge` | Status indicators |
| `Skeleton` | Loading states |
| `Separator` | Section dividers |
| `Tabs` | Multi-view pages |
| `DatePicker` | Tax period selection |
