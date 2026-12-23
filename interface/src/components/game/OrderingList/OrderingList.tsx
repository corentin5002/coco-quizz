'use client'

import {
  type Announcements,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  MouseSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import type { SyntheticEvent } from 'react'

import { AnswerContent, answerClassName } from '@/components/game/AnswerOption/AnswerOption'
import type { DisplayedOption } from '@/game/displayOptions'
import { plainText } from '@/utils/richText'

import './OrderingList.scss'

type Props = {
  options: DisplayedOption[]
  /** Called with every id, in the new order. */
  onReorder: (ids: string[]) => void
}

/** Answers to drag into the right order. */
export function OrderingList({ options, onReorder }: Props) {
  const ids = options.map((option) => option.id)
  const sensors = useSensors(
    // On the handle: starts at once.
    useSensor(PointerSensor),
    // Anywhere on the row with a mouse, or after a short press with a finger: a quick swipe scrolls.
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  function drop({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return
    onReorder(arrayMove(ids, ids.indexOf(String(active.id)), ids.indexOf(String(over.id))))
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCenter}
      onDragEnd={drop}
      accessibility={{
        announcements: announcementsFor(options),
        screenReaderInstructions: {
          draggable:
            'Appuie sur Espace pour prendre la réponse, sur les flèches pour la déplacer, puis sur Espace pour la poser.',
        },
      }}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="ordering-list">
          {options.map((option) => (
            <OrderingItem key={option.id} option={option} />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  )
}

const stopPropagation = (event: SyntheticEvent) => event.stopPropagation()

function OrderingItem({ option }: { option: DisplayedOption }) {
  const {
    attributes,
    isDragging,
    listeners,
    setActivatorNodeRef,
    setNodeRef,
    transform,
    transition,
  } = useSortable({ id: option.id })

  return (
    <li
      ref={setNodeRef}
      className={`${answerClassName(option)} ordering-list__item${isDragging ? ' ordering-list__item--dragged' : ''}`}
      // Vertical only: the row follows the finger without leaving the column.
      style={{ transform: transform ? `translateY(${transform.y}px)` : undefined, transition }}
      onMouseDown={listeners?.onMouseDown as never}
      onTouchStart={listeners?.onTouchStart as never}
    >
      <AnswerContent option={option} />
      <button
        ref={setActivatorNodeRef}
        type="button"
        className="ordering-list__handle"
        {...attributes}
        aria-label={`Déplacer ${plainText(option.label)}`}
        onPointerDown={listeners?.onPointerDown as never}
        onKeyDown={listeners?.onKeyDown as never}
        // Already handled by the pointer event.
        onMouseDown={stopPropagation}
        onTouchStart={stopPropagation}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />
        </svg>
      </button>
    </li>
  )
}

/** Read aloud by screen readers. */
function announcementsFor(options: DisplayedOption[]): Announcements {
  const label = (id: string | number) =>
    plainText(options.find((option) => option.id === id)?.label ?? [])
  const place = (id: string | number) => options.findIndex((option) => option.id === id) + 1

  return {
    onDragStart: ({ active }) => `${label(active.id)} prise, place ${place(active.id)}.`,
    onDragOver: ({ active, over }) =>
      over ? `${label(active.id)} en place ${place(over.id)}.` : undefined,
    onDragEnd: ({ active, over }) =>
      over ? `${label(active.id)} posée en place ${place(over.id)}.` : undefined,
    onDragCancel: ({ active }) => `Déplacement de ${label(active.id)} annulé.`,
  }
}
