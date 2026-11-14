
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const useSocket = () => {
  const { socket } = useAuth();
  const [latestIncident, setLatestIncident] = useState(null);

  useEffect(() => {
    if (!socket) return;

    const handleIncidentUpdate = (incident) => {
      console.log("Real-time incident received:", incident);
      setLatestIncident(incident);
    };

    socket.on("incident:updated", handleIncidentUpdate);

    return () => {
      socket.off("incident:updated", handleIncidentUpdate);
    };
  }, [socket]);

  return { socket, latestIncident };
};

export default useSocket;
