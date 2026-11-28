import { useParams } from 'react-router-dom';
import { GamePage } from './GamePage';

/** Онлайн-партия по ссылке: /game/:roomId. */
export function GameRoomPage() {
  const { roomId } = useParams();
  return <GamePage setup="online" roomId={roomId} />;
}
