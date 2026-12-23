import React from 'react'
import { Check, ChevronDown, ChevronRight } from 'lucide-react'
import { finished, colors } from './knowledge.js'

export function Tree({
  title,
  branches,
  select,
  collapsed = [],
  toggle,
  offline = false,
}) {
  const mid = Math.ceil(branches.length / 2)
  const wings = [branches.slice(0, mid), branches.slice(mid)]
  function wing(list, side) {
    return (
      <div className={'km-wing ' + side}>
        {list.map((b) => {
          const shut = collapsed.includes(b.index)
          const label = (
            <>
              <span>{String(b.index + 1).padStart(2, '0')}</span>
              <strong>{b.title}</strong>
              {!offline &&
                (shut ? <ChevronRight size={14} /> : <ChevronDown size={14} />)}
            </>
          )
          return (
            <section
              key={b.index}
              className="km-branch"
              style={{ '--tone': colors[b.index % colors.length] }}
            >
              {offline ? (
                <a className="km-head" href={'#chapter' + b.index}>
                  {label}
                </a>
              ) : (
                <button
                  className="km-head"
                  aria-expanded={!shut}
                  onClick={() => toggle(b.index)}
                >
                  {label}
                </button>
              )}
              <div className="km-leaves">
                {shut ? (
                  <div className="km-leaf">
                    <button onClick={() => toggle(b.index)}>
                      展开 {b.items.length} 个考点
                    </button>
                  </div>
                ) : (
                  b.items.map((item, i) => {
                    const content = (
                      <>
                        {!offline && finished(item) && (
                          <Check aria-label="已通关" size={14} />
                        )}
                        <span>{item.name}</span>
                        <b>{item.papers.size} 卷</b>
                      </>
                    )
                    return (
                      <div key={item.name} className="km-leaf">
                        {offline ? (
                          <a href={'#node' + b.index + '-' + i}>{content}</a>
                        ) : (
                          <button onClick={() => select(item)}>
                            {content}
                          </button>
                        )}
                      </div>
                    )
                  })
                )}
              </div>
            </section>
          )
        })}
      </div>
    )
  }
  return (
    <div className={'km-tree' + (branches.length === 1 ? ' single' : '')}>
      <div className="km-root">
        {title}
        <small>{branches.reduce((n, b) => n + b.items.length, 0)} 个考点</small>
      </div>
      {wing(wings[0], 'left')}
      {wing(wings[1], 'right')}
    </div>
  )
}
