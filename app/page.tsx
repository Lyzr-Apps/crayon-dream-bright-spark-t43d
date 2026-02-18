'use client'

import { useState, useCallback, useRef, useEffect } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogTitle, DialogDescription, DialogHeader } from '@/components/ui/dialog'
import { FiDownload, FiRefreshCw, FiImage, FiZap, FiStar } from 'react-icons/fi'
import { HiSparkles } from 'react-icons/hi'

const DOODLE_AGENT_ID = '6995de1e735bfbbf0afc6257'
const MAX_CHARS = 500

const EXAMPLE_PROMPTS = [
  'a cat riding a bicycle',
  'a dinosaur eating pizza',
  'a robot watering flowers',
  'a flying unicorn with rainbow',
  'a penguin surfing a wave',
  'a dragon having a tea party',
]

const SAMPLE_GALLERY: GalleryItem[] = [
  {
    id: 'sample-1',
    prompt: 'a cat riding a bicycle',
    imageUrl: 'https://placehold.co/512x512/FDE68A/92400E?text=Cat+on+Bike',
    description: 'A playful crayon drawing of a grinning tabby cat pedaling a wobbly red bicycle down a sunny sidewalk.',
    styleNotes: 'Childlike crayon strokes with bright primary colors',
    promptUsed: 'a cat riding a bicycle, kid doodle style, crayon art',
  },
  {
    id: 'sample-2',
    prompt: 'a dinosaur eating pizza',
    imageUrl: 'https://placehold.co/512x512/BBF7D0/166534?text=Dino+Pizza',
    description: 'A friendly T-Rex happily munching on an oversized slice of pepperoni pizza with cheese dripping down.',
    styleNotes: 'Bold marker lines with finger-paint fill colors',
    promptUsed: 'a dinosaur eating pizza, kindergarten art style',
  },
  {
    id: 'sample-3',
    prompt: 'a robot watering flowers',
    imageUrl: 'https://placehold.co/512x512/BFDBFE/1E40AF?text=Robot+Garden',
    description: 'A boxy silver robot with heart-shaped eyes gently watering a row of colorful daisies in a garden.',
    styleNotes: 'Pencil sketch outlines with watercolor wash',
    promptUsed: 'a robot watering flowers, child drawing style',
  },
]

interface GalleryItem {
  id: string
  prompt: string
  imageUrl: string
  description: string
  styleNotes: string
  promptUsed: string
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">{part}</strong>
    ) : (
      part
    )
  )
}

function CrayonStar({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
    </svg>
  )
}

function LoadingSkeleton() {
  return (
    <div className="paper-card p-6 flex flex-col items-center justify-center min-h-[360px] md:min-h-[420px] space-y-5">
      <div className="flex items-center gap-3 text-muted-foreground">
        <svg className="w-8 h-8 text-primary animate-scribble" viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeDasharray="1000">
          <path d="M 20 80 Q 30 20, 50 50 T 80 30" />
          <path d="M 10 60 Q 40 10, 60 40 T 90 20" />
          <circle cx="50" cy="50" r="30" />
        </svg>
        <span className="text-sm font-medium animate-pulse">Drawing in progress...</span>
      </div>
      <Skeleton className="w-full max-w-[380px] h-[280px] md:h-[340px] rounded-xl" />
      <div className="w-full max-w-[380px] space-y-2">
        <Skeleton className="h-4 w-3/4" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  )
}

function EmptyState({ onPromptClick }: { onPromptClick: (prompt: string) => void }) {
  return (
    <div className="paper-card p-8 md:p-12 flex flex-col items-center justify-center min-h-[360px] md:min-h-[420px] text-center">
      <div className="relative mb-6">
        <FiImage className="w-16 h-16 text-muted-foreground/40" />
        <CrayonStar className="absolute -top-2 -right-3 w-6 h-6 text-primary/60 animate-bounce-gentle" />
        <CrayonStar className="absolute -bottom-1 -left-3 w-4 h-4 text-accent/50 animate-bounce-gentle" style={{ animationDelay: '0.5s' }} />
      </div>
      <h3 className="text-lg font-semibold text-foreground mb-2">Your canvas is empty!</h3>
      <p className="text-sm text-muted-foreground mb-6 max-w-sm leading-relaxed">
        Type a fun idea above or pick one of these to get started. The AI will turn it into a 5-year-old&apos;s masterpiece!
      </p>
      <div className="flex flex-wrap gap-2 justify-center max-w-md">
        {EXAMPLE_PROMPTS.slice(0, 4).map((prompt) => (
          <button
            key={prompt}
            onClick={() => onPromptClick(prompt)}
            className="px-3 py-1.5 text-xs font-medium rounded-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200 hover:scale-105 border border-border"
          >
            {prompt}
          </button>
        ))}
      </div>
    </div>
  )
}

function ImageDisplay({ item, onDownload }: { item: GalleryItem; onDownload: (url: string, name: string) => void }) {
  return (
    <div className="paper-card p-4 md:p-6 torn-edge space-y-4">
      <div className="relative group overflow-hidden rounded-lg">
        <img
          src={item.imageUrl}
          alt={item.description || item.prompt}
          className="w-full max-h-[480px] object-contain rounded-lg transition-transform duration-500 group-hover:scale-[1.02]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg" />
        <Button
          size="sm"
          className="absolute bottom-3 right-3 opacity-0 group-hover:opacity-100 transition-all duration-300 bg-primary text-primary-foreground shadow-lg hover:shadow-xl"
          onClick={() => onDownload(item.imageUrl, `kiddoodle-${item.id}.png`)}
        >
          <FiDownload className="w-4 h-4 mr-1.5" />
          Download
        </Button>
      </div>
      <div className="space-y-3">
        <div className="flex items-start gap-2">
          <Badge variant="secondary" className="shrink-0 mt-0.5">Prompt</Badge>
          <p className="text-sm text-foreground font-medium leading-relaxed">{item.prompt}</p>
        </div>
        {item.description && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Description</p>
            <div className="text-sm text-foreground/80 leading-relaxed">{renderMarkdown(item.description)}</div>
          </div>
        )}
        {item.styleNotes && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Style Notes</p>
            <p className="text-sm text-foreground/70 leading-relaxed">{item.styleNotes}</p>
          </div>
        )}
        {item.promptUsed && (
          <div className="space-y-1">
            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Augmented Prompt</p>
            <p className="text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2 font-mono leading-relaxed">{item.promptUsed}</p>
          </div>
        )}
      </div>
    </div>
  )
}

function GalleryThumbnail({ item, onClick, onDownload }: { item: GalleryItem; onClick: () => void; onDownload: (e: React.MouseEvent) => void }) {
  return (
    <div className="group relative cursor-pointer rounded-xl overflow-hidden border border-border bg-card shadow-sm hover:shadow-md transition-all duration-300 hover:scale-[1.03]" onClick={onClick}>
      <div className="aspect-square overflow-hidden">
        <img
          src={item.imageUrl}
          alt={item.prompt}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
          loading="lazy"
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="absolute bottom-0 left-0 right-0 p-2.5 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
        <p className="text-xs text-white font-medium truncate drop-shadow-sm">{item.prompt}</p>
      </div>
      <button
        onClick={onDownload}
        className="absolute top-2 right-2 w-7 h-7 flex items-center justify-center rounded-full bg-white/80 backdrop-blur-sm text-foreground opacity-0 group-hover:opacity-100 transition-all duration-300 hover:bg-white shadow-sm"
        aria-label="Download"
      >
        <FiDownload className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}

function AgentInfoSection({ isGenerating }: { isGenerating: boolean }) {
  return (
    <Card className="glass-card border-border/50">
      <CardContent className="p-4">
        <div className="flex items-center gap-3">
          <div className={cn("w-2.5 h-2.5 rounded-full shrink-0 transition-colors duration-300", isGenerating ? "bg-primary animate-pulse" : "bg-green-500")}>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-semibold text-foreground truncate">Doodle Generator Agent</p>
            <p className="text-xs text-muted-foreground truncate">AI image generation -- turns text prompts into childlike artwork</p>
          </div>
          <Badge variant={isGenerating ? 'default' : 'secondary'} className="shrink-0 text-xs">
            {isGenerating ? 'Active' : 'Ready'}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}

export default function Page() {
  const [prompt, setPrompt] = useState('')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentImage, setCurrentImage] = useState<GalleryItem | null>(null)
  const [gallery, setGallery] = useState<GalleryItem[]>([])
  const [selectedGalleryItem, setSelectedGalleryItem] = useState<GalleryItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const [idCounter, setIdCounter] = useState(0)

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [])

  const displayGallery = showSampleData && gallery.length === 0 ? SAMPLE_GALLERY : gallery
  const displayCurrent = showSampleData && !currentImage ? SAMPLE_GALLERY[0] : currentImage

  const handlePromptChipClick = useCallback((chipPrompt: string) => {
    setPrompt(chipPrompt)
    if (textareaRef.current) {
      textareaRef.current.focus()
    }
  }, [])

  const handleDownload = useCallback((url: string, filename: string) => {
    const link = document.createElement('a')
    link.href = url
    link.download = filename
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || isGenerating) return

    setIsGenerating(true)
    setError(null)
    setCurrentImage(null)

    try {
      const result = await callAIAgent(prompt.trim(), DOODLE_AGENT_ID)

      if (result.success) {
        let imageUrl = ''
        const files = result?.module_outputs?.artifact_files
        if (Array.isArray(files) && files.length > 0) {
          imageUrl = files[0]?.file_url ?? ''
        }

        const description = result?.response?.result?.description ?? ''
        const styleNotes = result?.response?.result?.style_notes ?? ''
        const promptUsed = result?.response?.result?.prompt_used ?? ''

        if (!imageUrl) {
          setError('The drawing was created but no image was returned. Please try again!')
          setIsGenerating(false)
          return
        }

        const newItem: GalleryItem = {
          id: `doodle-${Date.now()}-${idCounter}`,
          prompt: prompt.trim(),
          imageUrl,
          description,
          styleNotes,
          promptUsed,
        }

        setIdCounter((prev) => prev + 1)
        setCurrentImage(newItem)
        setGallery((prev) => [newItem, ...prev])
        setPrompt('')
      } else {
        const errMsg = result?.error ?? result?.response?.message ?? 'Something went wrong'
        setError(errMsg)
      }
    } catch (err) {
      setError('Oops! The crayons broke. Try again!')
    } finally {
      setIsGenerating(false)
    }
  }, [prompt, isGenerating, idCounter])

  const handleRetry = useCallback(() => {
    setError(null)
    if (prompt.trim()) {
      handleGenerate()
    }
  }, [prompt, handleGenerate])

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault()
      handleGenerate()
    }
  }, [handleGenerate])

  const openGalleryDialog = useCallback((item: GalleryItem) => {
    setSelectedGalleryItem(item)
    setDialogOpen(true)
  }, [])

  const charCount = prompt.length

  return (
    <div className="min-h-screen gradient-bg">
      {/* Sticky Header */}
      <header className="sticky top-0 z-40 backdrop-blur-xl bg-background/80 border-b border-border/50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FiStar className="w-5 h-5 text-primary" />
              </div>
              <HiSparkles className="absolute -top-1 -right-1 w-4 h-4 text-accent" />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-foreground tracking-tight" style={{ letterSpacing: '-0.01em' }}>KidDoodle AI</h1>
              <p className="text-xs text-muted-foreground font-medium hidden sm:block">Turn your ideas into 5-year-old masterpieces!</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">Sample Data</Label>
            <Switch
              id="sample-toggle"
              checked={showSampleData}
              onCheckedChange={setShowSampleData}
            />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-6 md:py-10 space-y-6 md:space-y-8 pb-24">
        {/* Prompt Input Section */}
        <Card className="glass-card border-border/50 shadow-md">
          <CardContent className="p-5 md:p-6 space-y-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="doodle-prompt" className="text-sm font-semibold text-foreground">What should we draw?</Label>
                <span className={cn("text-xs font-medium tabular-nums transition-colors", charCount > MAX_CHARS ? "text-destructive" : charCount > MAX_CHARS * 0.8 ? "text-accent" : "text-muted-foreground")}>
                  {charCount}/{MAX_CHARS}
                </span>
              </div>
              <Textarea
                ref={textareaRef}
                id="doodle-prompt"
                value={prompt}
                onChange={(e) => {
                  if (e.target.value.length <= MAX_CHARS) {
                    setPrompt(e.target.value)
                  }
                }}
                onKeyDown={handleKeyDown}
                placeholder="Describe something fun... like 'a superhero hamster flying through space'"
                className="min-h-[100px] text-base resize-none bg-background/60 border-border focus:border-primary transition-colors"
                disabled={isGenerating}
                rows={3}
              />
            </div>

            {/* Example Prompt Chips */}
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground font-medium">Try one of these:</p>
              <div className="flex flex-wrap gap-2">
                {EXAMPLE_PROMPTS.map((examplePrompt) => (
                  <button
                    key={examplePrompt}
                    onClick={() => handlePromptChipClick(examplePrompt)}
                    disabled={isGenerating}
                    className="px-3 py-1.5 text-xs font-medium rounded-full bg-secondary text-secondary-foreground hover:bg-primary hover:text-primary-foreground transition-all duration-200 hover:scale-105 border border-border/60 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
                  >
                    {examplePrompt}
                  </button>
                ))}
              </div>
            </div>

            {/* Generate Button */}
            <Button
              onClick={handleGenerate}
              disabled={!prompt.trim() || isGenerating || charCount > MAX_CHARS}
              className="w-full h-12 text-base font-semibold shadow-md hover:shadow-lg transition-all duration-300 bg-primary text-primary-foreground hover:bg-primary/90"
              size="lg"
            >
              {isGenerating ? (
                <span className="flex items-center gap-2.5">
                  <FiRefreshCw className="w-5 h-5 animate-spin" />
                  Drawing your masterpiece...
                </span>
              ) : (
                <span className="flex items-center gap-2.5">
                  <FiZap className="w-5 h-5" />
                  Generate Drawing
                </span>
              )}
            </Button>

            <p className="text-xs text-center text-muted-foreground">Press Ctrl+Enter to generate</p>
          </CardContent>
        </Card>

        {/* Error State */}
        {error && (
          <Card className="border-destructive/30 bg-destructive/5 shadow-sm">
            <CardContent className="p-5 flex flex-col sm:flex-row items-center gap-4">
              <div className="flex-1 text-center sm:text-left">
                <p className="text-sm font-semibold text-destructive">Oops! The crayons broke.</p>
                <p className="text-xs text-muted-foreground mt-1">{error}</p>
              </div>
              <Button variant="outline" size="sm" onClick={handleRetry} className="shrink-0 border-destructive/30 text-destructive hover:bg-destructive/10">
                <FiRefreshCw className="w-4 h-4 mr-1.5" />
                Try Again
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Image Display Area */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <HiSparkles className="w-4 h-4 text-primary" />
            <h2 className="text-base font-semibold text-foreground" style={{ letterSpacing: '-0.01em' }}>Latest Creation</h2>
          </div>
          {isGenerating ? (
            <LoadingSkeleton />
          ) : displayCurrent ? (
            <ImageDisplay item={displayCurrent} onDownload={handleDownload} />
          ) : (
            <EmptyState onPromptClick={handlePromptChipClick} />
          )}
        </section>

        {/* Session Gallery */}
        {(displayGallery.length > 0) && (
          <section className="space-y-4">
            <Separator className="bg-border/50" />
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FiImage className="w-4 h-4 text-primary" />
                <h2 className="text-base font-semibold text-foreground" style={{ letterSpacing: '-0.01em' }}>Session Gallery</h2>
                <Badge variant="secondary" className="text-xs">{displayGallery.length}</Badge>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 md:gap-4">
              {displayGallery.map((item) => (
                <GalleryThumbnail
                  key={item.id}
                  item={item}
                  onClick={() => openGalleryDialog(item)}
                  onDownload={(e) => {
                    e.stopPropagation()
                    handleDownload(item.imageUrl, `kiddoodle-${item.id}.png`)
                  }}
                />
              ))}
            </div>
          </section>
        )}

        {/* Agent Info */}
        <section className="pt-2">
          <Separator className="bg-border/50 mb-4" />
          <AgentInfoSection isGenerating={isGenerating} />
        </section>
      </main>

      {/* Gallery Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl w-[95vw] max-h-[90vh] overflow-y-auto bg-background border-border p-0">
          <DialogHeader className="p-5 pb-0">
            <DialogTitle className="text-base font-semibold text-foreground pr-8">
              {selectedGalleryItem?.prompt ?? 'Doodle'}
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Full-size view of your generated artwork
            </DialogDescription>
          </DialogHeader>
          {selectedGalleryItem && (
            <div className="p-5 pt-3 space-y-4">
              <div className="relative group overflow-hidden rounded-xl bg-muted/30">
                <img
                  src={selectedGalleryItem.imageUrl}
                  alt={selectedGalleryItem.description || selectedGalleryItem.prompt}
                  className="w-full max-h-[60vh] object-contain rounded-xl"
                />
              </div>

              <div className="flex gap-2">
                <Button
                  size="sm"
                  onClick={() => handleDownload(selectedGalleryItem.imageUrl, `kiddoodle-${selectedGalleryItem.id}.png`)}
                  className="bg-primary text-primary-foreground"
                >
                  <FiDownload className="w-4 h-4 mr-1.5" />
                  Download
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setPrompt(selectedGalleryItem.prompt)
                    setDialogOpen(false)
                    if (textareaRef.current) {
                      textareaRef.current.focus()
                    }
                  }}
                >
                  <FiRefreshCw className="w-4 h-4 mr-1.5" />
                  Regenerate
                </Button>
              </div>

              <Separator className="bg-border/50" />

              <div className="space-y-3">
                {selectedGalleryItem.description && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Description</p>
                    <div className="text-sm text-foreground/80 leading-relaxed">{renderMarkdown(selectedGalleryItem.description)}</div>
                  </div>
                )}
                {selectedGalleryItem.styleNotes && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Style Notes</p>
                    <p className="text-sm text-foreground/70 leading-relaxed">{selectedGalleryItem.styleNotes}</p>
                  </div>
                )}
                {selectedGalleryItem.promptUsed && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Augmented Prompt</p>
                    <p className="text-xs text-muted-foreground bg-muted/50 rounded-md px-3 py-2 font-mono leading-relaxed">{selectedGalleryItem.promptUsed}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
