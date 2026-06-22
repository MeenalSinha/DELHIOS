'use client'

import { useEffect, useRef, useState } from 'react'
import Map, { Source, Layer, Popup, NavigationControl } from 'react-map-gl'
import type { MapRef } from 'react-map-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN || ''

interface DrishtiMapProps {
  wardData: any
  complaintData: any
  onWardClick?: (props: any) => void
  height?: string
}

const DELHI_CENTER = { longitude: 77.2090, latitude: 28.6139, zoom: 10.3 }

export function DrishtiMap({ wardData, complaintData, onWardClick, height = '600px' }: DrishtiMapProps) {
  const [popup, setPopup] = useState<any>(null)
  const mapRef = useRef<MapRef>(null);

  const wardCircleLayer: any = {
    id: 'ward-points',
    type: 'circle',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['get', 'active_complaints'], 0, 6, 20, 18],
      'circle-color': [
        'match', ['get', 'risk_level'],
        'red', '#EF4444',
        'yellow', '#EAB308',
        'green', '#22C55E',
        '#6B7280'
      ],
      'circle-opacity': 0.55,
      'circle-stroke-width': 1.5,
      'circle-stroke-color': [
        'match', ['get', 'risk_level'],
        'red', '#EF4444',
        'yellow', '#EAB308',
        'green', '#22C55E',
        '#6B7280'
      ],
    },
  }

  const complaintPointLayer: any = {
    id: 'complaint-points',
    type: 'circle',
    paint: {
      'circle-radius': 3.5,
      'circle-color': [
        'match', ['get', 'severity'],
        'critical', '#EF4444',
        'high', '#F97316',
        'medium', '#EAB308',
        'low', '#22C55E',
        '#6B7280'
      ],
      'circle-opacity': 0.85,
    },
  }

  if (!MAPBOX_TOKEN) {
    return (
      <div className="map-container bg-ink-700 flex items-center justify-center" style={{ height }}>
        <div className="text-center">
          <p className="text-sm text-ash-600 mb-1">Mapbox token not configured</p>
          <p className="text-2xs text-ash-500">Set NEXT_PUBLIC_MAPBOX_TOKEN in .env to enable DRISHTI live map</p>
        </div>
      </div>
    )
  }

  return (
    <div className="map-container" style={{ height }}>
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        initialViewState={DELHI_CENTER}
        mapStyle="mapbox://styles/mapbox/dark-v11"
        style={{ width: '100%', height: '100%' }}
        onClick={(e) => {
          const feature = e.features?.[0]
          if (feature) {
            setPopup({
              longitude: e.lngLat.lng,
              latitude: e.lngLat.lat,
              properties: feature.properties,
            })
            onWardClick?.(feature.properties)
          }
        }}
        interactiveLayerIds={['ward-points', 'complaint-points']}
      >
        <NavigationControl position="top-right" />

        {wardData && (
          <Source id="wards" type="geojson" data={wardData}>
            <Layer {...wardCircleLayer} />
          </Source>
        )}

        {complaintData && (
          <Source id="complaints" type="geojson" data={complaintData}>
            <Layer {...complaintPointLayer} />
          </Source>
        )}

        {popup && (
          <Popup
            longitude={popup.longitude}
            latitude={popup.latitude}
            onClose={() => setPopup(null)}
            closeButton={true}
            closeOnClick={false}
          >
            <div className="min-w-[160px]">
              <p className="font-bold text-xs mb-1">{popup.properties.name || popup.properties.title}</p>
              {popup.properties.health_score && (
                <p className="text-2xs text-ash-600">Health Score: {popup.properties.health_score}</p>
              )}
              {popup.properties.category && (
                <p className="text-2xs text-ash-600 capitalize">{popup.properties.category} — {popup.properties.severity}</p>
              )}
            </div>
          </Popup>
        )}
      </Map>
    </div>
  )
}
