import { useEffect, useMemo, useRef, useState } from 'react'

export default function Autocomplete({
  value,
  onChange,
  options,
  onSelect,
  placeholder,
  disabled,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const rootRef = useRef(null)
  const inputRef = useRef(null)

  // Basic filter: startsWith preferred, then includes; keep order stable
  const items = useMemo(() => {
    if (!Array.isArray(options)) return []
    const q = (value || '').trim().toLowerCase()
    if (!q) return options
    const starts = []
    const includes = []
    for (const opt of options) {
      const l = opt.label.toLowerCase()
      if (l.startsWith(q)) starts.push(opt)
      else if (l.includes(q)) includes.push(opt)
    }
    return [...starts, ...includes]
  }, [options, value])

  useEffect(() => {
    function handleClickOutside(e) {
      if (!rootRef.current) return
      if (!rootRef.current.contains(e.target)) {
        setOpen(false)
        setActiveIndex(-1)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleKeyDown = (e) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true)
      setActiveIndex(0)
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((i) => (i + 1) % Math.max(items.length, 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((i) => (i - 1 + Math.max(items.length, 1)) % Math.max(items.length, 1))
    } else if (e.key === 'Enter') {
      if (open && items.length > 0) {
        e.preventDefault()
        const idx = activeIndex >= 0 ? activeIndex : 0
        const choice = items[idx]
        if (choice) {
          onSelect(choice)
          setOpen(false)
          setActiveIndex(-1)
        }
      }
    } else if (e.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
      inputRef.current?.blur()
    }
  }

  return (
    <div className="autocomplete" ref={rootRef}>
      <input
        ref={inputRef}
        className="ac-input"
        value={value}
        onChange={(e) => { onChange(e.target.value); setOpen(true); setActiveIndex(-1) }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={disabled}
        aria-label={ariaLabel}
        autoComplete="off"
      />
      {open && items.length > 0 && !disabled && (
        <div className="ac-menu" role="listbox">
          {items.slice(0, 8).map((opt, idx) => (
            <div
              key={opt.value}
              role="option"
              aria-selected={idx === activeIndex}
              className={`ac-item${idx === activeIndex ? ' active' : ''}`}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseDown={(e) => {
                e.preventDefault()
              }}
              onClick={() => {
                onSelect(opt)
                setOpen(false)
                setActiveIndex(-1)
              }}
            >
              {opt.label}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
