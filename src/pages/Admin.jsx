import { useEffect, useState, useRef } from "react";
import {
  collection,
  getDocs,
  query,
  where,
  orderBy,
  addDoc,
  deleteDoc,
  doc,
  serverTimestamp,
  updateDoc
} from "firebase/firestore";
import { db } from "../firebase";

function Admin() {
  const [institutions, setInstitutions] = useState([]);
  const [selectedInstitution, setSelectedInstitution] = useState(null);
  const [buildings, setBuildings] = useState([]);
  const [selectedBuilding, setSelectedBuilding] = useState(null);
  const [floors, setFloors] = useState([]);
  const [selectedFloor, setSelectedFloor] = useState(null);

  const [zones, setZones] = useState([]);
  const [activeZone, setActiveZone] = useState(null);

  const [mode, setMode] = useState("pan");
  const [drawingShape, setDrawingShape] = useState(null);

  const [scale, setScale] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [panStart, setPanStart] = useState({ x: 0, y: 0 });

  const [pendingShape, setPendingShape] = useState(null);
  const [zoneNameInput, setZoneNameInput] = useState("");

  const [dragMode, setDragMode] = useState(null);
  const [activeVertexIndex, setActiveVertexIndex] = useState(null);
  const canvasRef = useRef(null);
// null | "move" | "resize-br" | "resize-tr" | etc

  // ================= FETCH =================

  useEffect(() => {
    const fetchInstitutions = async () => {
      const snapshot = await getDocs(collection(db, "institutions"));
      setInstitutions(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };
    fetchInstitutions();
  }, []);

  useEffect(() => {
    if (!selectedInstitution) return;

    const fetchBuildings = async () => {
      const q = query(
        collection(db, "buildings"),
        where("institutionId", "==", selectedInstitution.id)
      );
      const snapshot = await getDocs(q);
      setBuildings(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    fetchBuildings();
    setSelectedBuilding(null);
    setSelectedFloor(null);
    setZones([]);
  }, [selectedInstitution]);

  useEffect(() => {
    if (!selectedBuilding) return;

    const fetchFloors = async () => {
      const q = query(
        collection(db, "floors"),
        where("buildingId", "==", selectedBuilding.id),
        orderBy("floorNumber", "asc")
      );
      const snapshot = await getDocs(q);
      setFloors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    };

    fetchFloors();
    setSelectedFloor(null);
    setZones([]);
  }, [selectedBuilding]);

  const fetchZones = async (floorId) => {
    const q = query(collection(db, "zones"), where("floorId", "==", floorId));
    const snapshot = await getDocs(q);
    setZones(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
  };

  useEffect(() => {
    if (!selectedFloor) return;
    fetchZones(selectedFloor.id);
    setScale(1);
    setOffset({ x: 0, y: 0 });
  }, [selectedFloor]);

  // ================= SAVE =================

  const deleteZone = async () => {
    if (!activeZone) return;
    await deleteDoc(doc(db, "zones", activeZone.id));
    setActiveZone(null);
    fetchZones(selectedFloor.id);
  };

  // ================= UTIL =================

  const getCoords = (e) => {
  const rect = canvasRef.current.getBoundingClientRect();

  return {
    x: (e.clientX - rect.left - offset.x) / scale,
    y: (e.clientY - rect.top - offset.y) / scale
  };
};

  // ================= UI COMPONENTS =================

  const Section = ({ title, children }) => (
    <div style={{ marginBottom: "20px" }}>
      <h4 style={{ marginBottom: "10px", color: "#374151" }}>{title}</h4>
      <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
        {children}
      </div>
    </div>
  );

  const SidebarButton = ({ active, children, ...props }) => (
    <button
      {...props}
      style={{
        padding: "8px 10px",
        borderRadius: "6px",
        border: "none",
        textAlign: "left",
        backgroundColor: active ? "#e0f2fe" : "transparent",
        fontWeight: active ? "600" : "400",
        cursor: "pointer"
      }}
    >
      {children}
    </button>
  );

  const ModeButton = ({ active, children, ...props }) => (
    <button
      {...props}
      style={{
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #d1d5db",
        backgroundColor: active ? "#2563eb" : "white",
        color: active ? "white" : "black",
        cursor: "pointer"
      }}
    >
      {children}
    </button>
  );

  // ================= RENDER =================

  return (
    <div style={{ display: "flex", height: "100vh", fontFamily: "Inter, sans-serif", backgroundColor: "#f3f4f6" }}>

      {/* SIDEBAR */}
      <div style={{
        width: "300px",
        backgroundColor: "white",
        borderRight: "1px solid #e5e7eb",
        padding: "20px",
        overflowY: "auto"
      }}>

        <h2 style={{ marginBottom: "20px" }}>Campus Builder</h2>

        <Section title="Institutions">
          {institutions.map(inst => (
            <SidebarButton
              key={inst.id}
              active={selectedInstitution?.id === inst.id}
              onClick={() => setSelectedInstitution(inst)}
            >
              {inst.name}
            </SidebarButton>
          ))}
        </Section>

        {selectedInstitution && (
          <Section title="Buildings">
            {buildings.map(b => (
              <SidebarButton
                key={b.id}
                active={selectedBuilding?.id === b.id}
                onClick={() => setSelectedBuilding(b)}
              >
                {b.name}
              </SidebarButton>
            ))}
          </Section>
        )}

        {selectedBuilding && (
          <Section title="Floors">
            {floors.map(f => (
              <SidebarButton
                key={f.id}
                active={selectedFloor?.id === f.id}
                onClick={() => setSelectedFloor(f)}
              >
                Floor {f.floorNumber}
              </SidebarButton>
            ))}
          </Section>
        )}

        {selectedFloor && (
          <Section title="Zones">
            {zones.map(zone => (
              <SidebarButton
                key={zone.id}
                active={activeZone?.id === zone.id}
                onClick={() => setActiveZone(zone)}
              >
                {zone.name}
              </SidebarButton>
            ))}
          </Section>
        )}
      </div>

      {/* MAIN WORKSPACE */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", padding: "24px" }}>

        {selectedFloor ? (
          <>
            <div style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px"
            }}>
              <h3 style={{ margin: 0 }}>
                Editing Floor {selectedFloor.floorNumber}
              </h3>

              <div style={{ display: "flex", gap: "10px" }}>
                <ModeButton active={mode === "pan"} onClick={() => setMode("pan")}>Pan</ModeButton>
                <ModeButton active={mode === "polygon"} onClick={() => setMode("polygon")}>Polygon</ModeButton>
                <ModeButton active={mode === "rectangle"} onClick={() => setMode("rectangle")}>Rectangle</ModeButton>
                <ModeButton active={mode === "circle"} onClick={() => setMode("circle")}>Circle</ModeButton>
                {activeZone && (
                  <button
                    onClick={deleteZone}
                    style={{
                      padding: "8px 14px",
                      borderRadius: "6px",
                      border: "none",
                      backgroundColor: "#dc2626",
                      color: "white",
                      cursor: "pointer"
                    }}
                  >
                    Delete
                  </button>
                )}
              </div>
            </div>

            {pendingShape && (
              <div style={{
                backgroundColor: "white",
                padding: "15px",
                borderRadius: "10px",
                boxShadow: "0 2px 6px rgba(0,0,0,0.05)",
                marginBottom: "20px",
                display: "flex",
                gap: "10px"
              }}>
                <input
                  placeholder="Enter zone name"
                  value={zoneNameInput}
                  onChange={(e) => setZoneNameInput(e.target.value)}
                  style={{
                    flex: 1,
                    padding: "8px 10px",
                    borderRadius: "6px",
                    border: "1px solid #d1d5db"
                  }}
                />
                <button
                  onClick={async () => {
                    if (!zoneNameInput.trim()) return;

                    await addDoc(collection(db, "zones"), {
                      shapeType: pendingShape.shapeType,
                      geometry: pendingShape.geometry,
                      floorId: selectedFloor.id,
                      name: zoneNameInput.trim(),
                      createdAt: serverTimestamp()
                    });

                    setPendingShape(null);
                    setZoneNameInput("");
                    fetchZones(selectedFloor.id);
                    setMode("pan");
                  }}
                  style={{
                    padding: "8px 14px",
                    borderRadius: "6px",
                    border: "none",
                    backgroundColor: "#2563eb",
                    color: "white",
                    cursor: "pointer"
                  }}
                >
                  Save Zone
                </button>
              </div>
            )}

            {/* CANVAS (YOUR ORIGINAL CANVAS LOGIC BELOW UNCHANGED) */}
            <div
              ref={canvasRef}
              style={{
                flex: 1,
                backgroundColor: "white",
                borderRadius: "14px",
                border: "1px solid #e5e7eb",
                boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                overflow: "hidden",
                position: "relative",
                cursor: mode === "pan" ? "grab" : "crosshair"
              }}

              onMouseDown={(e) => {
                if (mode === "pan") {
                  setIsPanning(true);
                  setPanStart({ x: e.clientX - offset.x, y: e.clientY - offset.y });
                }

                if (mode === "rectangle") {
                  const { x, y } = getCoords(e);
                  setDrawingShape({
                    shapeType: "rectangle",
                    geometry: { x, y, width: 0, height: 0 }
                  });
                }

                if (mode === "circle") {
                  const { x, y } = getCoords(e);
                  setDrawingShape({
                    shapeType: "circle",
                    geometry: { cx: x, cy: y, radius: 0 }
                  });
                }

                if (mode === "polygon") {
  const { x, y } = getCoords(e);

  setDrawingShape(prev => {
    if (!prev) {
      return {
        shapeType: "polygon",
        geometry: { points: [{ x, y }] }
      };
    }

    const firstPoint = prev.geometry.points[0];
    const dx = x - firstPoint.x;
    const dy = y - firstPoint.y;
    const distance = Math.sqrt(dx * dx + dy * dy);

    // If close to first point → finish polygon
    if (distance < 10 && prev.geometry.points.length > 2) {
      setPendingShape(prev);
      return null;
    }

    return {
      ...prev,
      geometry: {
        points: [...prev.geometry.points, { x, y }]
      }
    };
  });
}
              }}

              onMouseMove={(e) => {
  // ================= MOVE SHAPE =================

  // ================= POLYGON PREVIEW =================
if (drawingShape?.shapeType === "polygon") {
  const { x, y } = getCoords(e);

  setDrawingShape(prev => ({
    ...prev,
    previewPoint: { x, y }
  }));
}

  if (dragMode === "move" && activeZone) {
    const { x, y } = getCoords(e);
    const dx = x - panStart.x;
    const dy = y - panStart.y;

    setZones(prevZones =>
  prevZones.map(zone => {
    if (zone.id !== activeZone.id) return zone;

    if (zone.shapeType === "rectangle") {
      return {
        ...zone,
        geometry: {
          ...zone.geometry,
          x: zone.geometry.x + dx,
          y: zone.geometry.y + dy
        }
      };
    }

    if (zone.shapeType === "circle") {
      return {
        ...zone,
        geometry: {
          ...zone.geometry,
          cx: zone.geometry.cx + dx,
          cy: zone.geometry.cy + dy
        }
      };
    }

    if (zone.shapeType === "polygon") {
  return {
    ...zone,
    geometry: {
      ...zone.geometry,
      points: zone.geometry.points.map(p => ({
        x: p.x + dx,
        y: p.y + dy
      }))
    }
  };
}

    return zone;
  })
);
setActiveZone(prev => {
  if (prev.shapeType === "polygon") {
    return {
      ...prev,
      geometry: {
        ...prev.geometry,
        points: prev.geometry.points.map(p => ({
          x: p.x + dx,
          y: p.y + dy
        }))
      }
    };
  }

  if (prev.shapeType === "circle") {
    return {
      ...prev,
      geometry: {
        ...prev.geometry,
        cx: prev.geometry.cx + dx,
        cy: prev.geometry.cy + dy
      }
    };
  }

  return {
    ...prev,
    geometry: {
      ...prev.geometry,
      x: prev.geometry.x + dx,
      y: prev.geometry.y + dy
    }
  };
});
    setPanStart({ x, y });
    return; // IMPORTANT: stop here
  }

  // ================= RESIZE RECT =================
  if (dragMode === "resize-br" && activeZone?.shapeType === "rectangle") {
  const { x, y } = getCoords(e);

  setZones(prevZones =>
    prevZones.map(zone => {
      if (zone.id !== activeZone.id) return zone;

      const newWidth = x - zone.geometry.x;
      const newHeight = y - zone.geometry.y;

      return {
        ...zone,
        geometry: {
          ...zone.geometry,
          width: newWidth < 5 ? 5 : newWidth,
          height: newHeight < 5 ? 5 : newHeight
        }
      };
    })
  );

  setActiveZone(prev => ({
    ...prev,
    geometry: {
      ...prev.geometry,
      width: x - prev.geometry.x < 5 ? 5 : x - prev.geometry.x,
      height: y - prev.geometry.y < 5 ? 5 : y - prev.geometry.y
    }
  }));

  return;
}

// ================= RESIZE CIRCLE =================
if (dragMode === "resize-circle" && activeZone?.shapeType === "circle") {
  const { x, y } = getCoords(e);

  setZones(prevZones =>
    prevZones.map(zone => {
      if (zone.id !== activeZone.id) return zone;

      const dx = x - zone.geometry.cx;
      const dy = y - zone.geometry.cy;
      const newRadius = Math.sqrt(dx * dx + dy * dy);

      return {
        ...zone,
        geometry: {
          ...zone.geometry,
          radius: newRadius < 5 ? 5 : newRadius
        }
      };
    })
  );

  setActiveZone(prev => {
    const dx = x - prev.geometry.cx;
    const dy = y - prev.geometry.cy;
    const newRadius = Math.sqrt(dx * dx + dy * dy);

    return {
      ...prev,
      geometry: {
        ...prev.geometry,
        radius: newRadius < 5 ? 5 : newRadius
      }
    };
  });

  return;
}

// ================= RESIZE POLYGON VERTEX =================
if (
  dragMode === "resize-vertex" &&
  activeZone?.shapeType === "polygon" &&
  activeVertexIndex !== null
) {
  const { x, y } = getCoords(e);

  setZones(prevZones =>
    prevZones.map(zone => {
      if (zone.id !== activeZone.id) return zone;

      const newPoints = zone.geometry.points.map((p, index) =>
        index === activeVertexIndex ? { x, y } : p
      );

      return {
        ...zone,
        geometry: {
          ...zone.geometry,
          points: newPoints
        }
      };
    })
  );

  setActiveZone(prev => {
    const newPoints = prev.geometry.points.map((p, index) =>
      index === activeVertexIndex ? { x, y } : p
    );

    return {
      ...prev,
      geometry: {
        ...prev.geometry,
        points: newPoints
      }
    };
  });

  return;
}

  // ================= PAN CANVAS =================
  if (mode === "pan" && isPanning) {
    setOffset({
      x: e.clientX - panStart.x,
      y: e.clientY - panStart.y
    });
  }

  // ================= DRAW RECT =================
  if (drawingShape?.shapeType === "rectangle") {
    const { x, y } = getCoords(e);
    setDrawingShape(prev => ({
      ...prev,
      geometry: {
        ...prev.geometry,
        width: x - prev.geometry.x,
        height: y - prev.geometry.y
      }
    }));
  }

  // ================= DRAW CIRCLE =================
  if (drawingShape?.shapeType === "circle") {
    const { x, y } = getCoords(e);
    const dx = x - drawingShape.geometry.cx;
    const dy = y - drawingShape.geometry.cy;
    const radius = Math.sqrt(dx * dx + dy * dy);

    setDrawingShape(prev => ({
      ...prev,
      geometry: { ...prev.geometry, radius }
    }));
  }
}}

              onMouseUp={async () => {
  setIsPanning(false);

  if (dragMode && activeZone) {
    await updateDoc(doc(db, "zones", activeZone.id), {
      geometry: activeZone.geometry
    });
  }
  setDragMode(null);
  if (drawingShape && mode !== "polygon") {
    setPendingShape(drawingShape);
    setDrawingShape(null);
  }
}}

              onDoubleClick={() => {
                if (drawingShape?.shapeType === "polygon") {
                  setPendingShape(drawingShape);
                  setDrawingShape(null);
                }
              }}

              onWheel={(e) => {
                if (mode !== "pan") return;
                e.preventDefault();
                const zoom = 0.1;
                const newScale = e.deltaY < 0 ? scale + zoom : scale - zoom;
                if (newScale < 0.5 || newScale > 3) return;
                setScale(newScale);
              }}
            >
              <div
                style={{
                  transform: `translate(${offset.x}px, ${offset.y}px) scale(${scale})`,
                  transformOrigin: "top left",
                  position: "absolute"
                }}
              >
                <img
                  src={selectedFloor.mapImageUrl}
                  alt="Floor"
                  width={selectedFloor.width}
                  height={selectedFloor.height}
                />

                <svg
                  width={selectedFloor.width}
                  height={selectedFloor.height}
                  style={{ position: "absolute", top: 0, left: 0 }}
                >
                  {zones.map(zone => {
                    const isActive = activeZone?.id === zone.id;

                    if (zone.shapeType === "rectangle") {
  const g = zone.geometry;

  return (
    <g key={zone.id}>
      <rect
        x={g.x}
        y={g.y}
        width={g.width}
        height={g.height}
        fill={isActive ? "rgba(255,0,0,0.4)" : "rgba(0,128,255,0.3)"}
        stroke={isActive ? "red" : "blue"}
        strokeWidth="2"
        onMouseDown={(e) => {
          e.stopPropagation();
          setActiveZone(zone);
setDragMode("move");
setActiveVertexIndex(null);
setIsPanning(false); // VERY IMPORTANT
const coords = getCoords(e);
setPanStart(coords);
        }}
        style={{ cursor: "move" }}
      />

      {isActive && (
        <circle
          cx={g.x + g.width}
          cy={g.y + g.height}
          r={6}
          fill="white"
          stroke="red"
          strokeWidth="2"
          onMouseDown={(e) => {
  e.stopPropagation();
  setDragMode("resize-br");
  const coords = getCoords(e);
  setPanStart(coords);
}}
          style={{ cursor: "nwse-resize" }}
        />
      )}
    </g>
  );
}

                    if (zone.shapeType === "circle") {
  const g = zone.geometry;

  return (
    <g key={zone.id}>
      <circle
        cx={g.cx}
        cy={g.cy}
        r={g.radius}
        fill={isActive ? "rgba(255,0,0,0.4)" : "rgba(0,128,255,0.3)"}
        stroke={isActive ? "red" : "blue"}
        strokeWidth="2"
        onMouseDown={(e) => {
          e.stopPropagation();
          setActiveZone(zone);
          setDragMode("move");
          const coords = getCoords(e);
          setPanStart(coords);
        }}
        style={{ cursor: "move" }}
      />

      {isActive && (
        <circle
          cx={g.cx + g.radius}
          cy={g.cy}
          r={6}
          fill="white"
          stroke="red"
          strokeWidth="2"
          style={{ cursor: "ew-resize" }}
          onMouseDown={(e) => {
            e.stopPropagation();
            setDragMode("resize-circle");
          }}
        />
      )}
    </g>
  );
}

                    if (zone.shapeType === "polygon") {
  const points = zone.geometry.points;

  return (
    <g key={zone.id}>
      <polygon
        points={points.map(p => `${p.x},${p.y}`).join(" ")}
        fill={isActive ? "rgba(255,0,0,0.4)" : "rgba(0,128,255,0.3)"}
        stroke={isActive ? "red" : "blue"}
        strokeWidth="2"
        onClick={(e) => {
          e.stopPropagation();
          setActiveZone(zone);
        }}
        style={{ cursor: "pointer" }}
      />

      {isActive &&
        points.map((p, i) => (
         <circle
  key={i}
  cx={p.x}
  cy={p.y}
  r={5}
  fill="white"
  stroke="red"
  strokeWidth="2"
  style={{ cursor: "move" }}
  onMouseDown={(e) => {
    e.stopPropagation();
    setActiveZone(zone);
    setDragMode("resize-vertex");
    setActiveVertexIndex(i);
  }}
/>
        ))
      }
    </g>
  );
}

                    return null;
                  })}

                  {drawingShape?.shapeType === "rectangle" && (
                    <rect
                      x={drawingShape.geometry.x}
                      y={drawingShape.geometry.y}
                      width={drawingShape.geometry.width}
                      height={drawingShape.geometry.height}
                      fill="rgba(0,255,0,0.3)"
                      stroke="green"
                    />
                  )}

                  

                  {drawingShape?.shapeType === "circle" && (
                    <circle
                      cx={drawingShape.geometry.cx}
                      cy={drawingShape.geometry.cy}
                      r={drawingShape.geometry.radius}
                      fill="rgba(0,255,0,0.3)"
                      stroke="green"
                    />
                  )}

                  {drawingShape?.shapeType === "polygon" && (
  <>
    <polyline
      points={[
        ...drawingShape.geometry.points.map(p => `${p.x},${p.y}`),
        ...(drawingShape.previewPoint
          ? [`${drawingShape.previewPoint.x},${drawingShape.previewPoint.y}`]
          : [])
      ].join(" ")}
      fill="none"
      stroke="green"
      strokeWidth="2"
    />

    {drawingShape.geometry.points.map((p, i) => (
      <circle
        key={i}
        cx={p.x}
        cy={p.y}
        r={4}
        fill="green"
      />
    ))}
  </>
)}
                </svg>
              </div>
            </div>
          </>
        ) : (
          <div style={{ textAlign: "center", marginTop: "120px", color: "#6b7280" }}>
            Select a floor to start editing
          </div>
        )}
      </div>
    </div>
  );
}

export default Admin;