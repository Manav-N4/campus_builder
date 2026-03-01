import { useEffect, useState } from "react";
import {
  collection,
  getDocs,
  query,
  where
} from "firebase/firestore";
import { db } from "../firebase";

function Viewer() {
  const [selectedFloor, setSelectedFloor] = useState(null);
  const [zones, setZones] = useState([]);
  const [activeZone, setActiveZone] = useState(null);

  useEffect(() => {
    const loadFirstFloor = async () => {
      const floorSnapshot = await getDocs(collection(db, "floors"));
      const firstFloor = floorSnapshot.docs[0];

      if (!firstFloor) return;

      const floorData = {
        id: firstFloor.id,
        ...firstFloor.data()
      };

      setSelectedFloor(floorData);

      const q = query(
        collection(db, "zones"),
        where("floorId", "==", firstFloor.id)
      );

      const zoneSnapshot = await getDocs(q);
      const zoneData = zoneSnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));

      setZones(zoneData);
    };

    loadFirstFloor();
  }, []);

  if (!selectedFloor) return <p>Loading...</p>;

  return (
    <div style={{ padding: "40px" }}>
      <h1>Campus Viewer</h1>

      <div style={{ position: "relative", display: "inline-block" }}>
        <img
          src={selectedFloor.mapImageUrl}
          alt="Floor Plan"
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

            // ================= RECTANGLE =================
            if (zone.shapeType === "rectangle") {
              const g = zone.geometry;

              return (
                <rect
                  key={zone.id}
                  x={g.x}
                  y={g.y}
                  width={g.width}
                  height={g.height}
                  fill={
                    isActive
                      ? "rgba(255,0,0,0.4)"
                      : "rgba(0,128,255,0.3)"
                  }
                  stroke="blue"
                  strokeWidth="2"
                  onClick={() => setActiveZone(zone)}
                  style={{ cursor: "pointer" }}
                />
              );
            }

            // ================= CIRCLE =================
            if (zone.shapeType === "circle") {
              const g = zone.geometry;

              return (
                <circle
                  key={zone.id}
                  cx={g.cx}
                  cy={g.cy}
                  r={g.radius}
                  fill={
                    isActive
                      ? "rgba(255,0,0,0.4)"
                      : "rgba(0,128,255,0.3)"
                  }
                  stroke="blue"
                  strokeWidth="2"
                  onClick={() => setActiveZone(zone)}
                  style={{ cursor: "pointer" }}
                />
              );
            }

            // ================= POLYGON =================
            if (zone.shapeType === "polygon") {
              const points = zone.geometry?.points || [];

              return (
                <polygon
                  key={zone.id}
                  points={points
                    .map(p => `${p.x},${p.y}`)
                    .join(" ")}
                  fill={
                    isActive
                      ? "rgba(255,0,0,0.4)"
                      : "rgba(0,128,255,0.3)"
                  }
                  stroke="blue"
                  strokeWidth="2"
                  onClick={() => setActiveZone(zone)}
                  style={{ cursor: "pointer" }}
                />
              );
            }

            return null;
          })}
        </svg>
      </div>

      {activeZone && (
        <div style={{ marginTop: "20px" }}>
          <h3>{activeZone.name}</h3>
          <p>Type: {activeZone.shapeType}</p>
        </div>
      )}
    </div>
  );
}

export default Viewer;