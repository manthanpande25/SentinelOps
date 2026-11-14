
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";

const useLiveLogs = () => {
  const { socket } = useAuth();
  const [liveLogs, setLiveLogs] = useState([]);

  useEffect(() => {
    if (!socket) return;

    const handleNewLog = (log) => {
      console.log("New live log received:", log);

      setLiveLogs((previousLogs) => [
        log,
        ...previousLogs,
      ]);
    };

    socket.on("log:created", handleNewLog);

    return () => {
      socket.off("log:created", handleNewLog);
    };
  }, [socket]);

  return { socket, liveLogs };
};

export default useLiveLogs;
