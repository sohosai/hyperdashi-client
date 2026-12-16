import { Fragment } from 'react'
import { ConnectorIcon } from './ConnectorIcon'

interface ConnectionVisualizationProps {
  connections: string[]
  size?: 'sm' | 'md' | 'lg'
}

export function ConnectionVisualization({ connections, size = 'md' }: ConnectionVisualizationProps) {
  if (!connections.length) return <span className="text-default-400">–</span>
  return (
    <div className={`hd-ports hd-ports-${size}`} role="list" aria-label="接続端子">
      {connections.map((name, index) => (
        <Fragment key={index}>
          {index > 0 && size !== 'sm' && <span aria-hidden="true" className="hd-port-gap" />}
          <span className="hd-port" role="listitem" title={name}>
            <ConnectorIcon name={name} />
            <span>{name}</span>
          </span>
        </Fragment>
      ))}
    </div>
  )
}