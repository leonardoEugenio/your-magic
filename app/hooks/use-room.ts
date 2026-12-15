"use client";

import { preloadSounds } from "@/app/lib/sound-player";
import { loadSprites } from "@/app/lib/sprites";
import { useCallback, useEffect, useRef, useState } from "react";
import { towerSideVeto } from "@/app/lib/tower-lift";
import { useScopeState } from "@/app/hooks/use-scope";
import { useLobby } from "@/app/hooks/use-lobby";
import { createSelfMotion, predictStep, reconcile, speedOf, viewSolid, type SelfMotion } from "@/app/lib/self-prediction";
import { useNotice } from "@/app/hooks/use-notice";
import { useChatLog } from "@/app/hooks/use-chat";
import { useDryFire } from "@/app/hooks/use-dry-fire-hint";
import { connectSocket, socketUrl } from "@/app/lib/reconnecting-socket";
import { angleDifference, createAimThrottle, type AimThrottle } from "@/app/lib/aim-throttle";
import type { ClientMessage, ServerMessage } from "@/app/lib/room-messages";
import { decodeView, withViewDelta } from "@/app/lib/view-delta";
import type { PlayerView } from "@/app/types/cave";
import type { ShopItemId } from "@/app/types/shop";


export function useRoom() {
  const socketRef = useRef<WebSocket | null>(null);
  const pointerAimActive = useRef(false);
  // A mira já foi decidida aqui (mouse ou passo): a do servidor não a sobrescreve mais.
  const aimDecided = useRef(false);
  // Previsão do próprio boneco (be15) e a última view, para a colisão prevista.
  const [selfMotion] = useState<SelfMotion>(createSelfMotion);
  const viewRef = useRef<PlayerView | null>(null);
  const aimAngleRef = useRef(0);
  const [connected, setConnected] = useState(false);
  const [view, setView] = useState<PlayerView | null>(null);
  const [aimAngle, setAimAngle] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const { notice, showNotice, dismissNotice } = useNotice();
  const { dryFireId, playSounds } = useDryFire();
  const { messages: chat, receive: receiveChat, clear: clearChat } = useChatLog();

  const send = useCallback((message: ClientMessage) => {
    // Sem a conexão aberta (ainda abrindo ou já caída) a mensagem é descartada: enviar
    // assim lançaria um erro dentro do teclado ou do mouse.
    const socket = socketRef.current;
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  }, []);
  // Salas: lista, lobby e os pedidos (use-lobby.ts).
  const rooms = useLobby(send);
  const handleRoom = rooms.handle;

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const message = JSON.parse(event.data) as ServerMessage;
      // be29: sons do mundo ao alcance: tocam direto, sem passar pelo estado do React.
      if (message.type === "sounds") return playSounds(message.sounds, viewRef.current);
      if (message.type === "notice") return showNotice(message.code, message.balance);
      if (message.type === "chat") return receiveChat(message.entry);
      if (message.type === "error") return setError(message.message);
      setError(null);
      if (handleRoom(message)) {
        // De volta ao lobby (fim da partida) ou fora da sala: a caverna sai da tela.
        if (message.type === "left" || (message.type === "lobby" && message.lobby.phase === "lobby")) {
          viewRef.current = null;
          setView(null);
          clearChat();
        }
        return;
      }
      if (message.type === "view") {
        // Primeira view: baixa os sons antes do primeiro toque, mas só depois da arte, que a caverna
        // espera para aparecer (quem passou pela sala já tem tudo; isto cobre quem chega direto).
        if (!viewRef.current) void loadSprites().then(preloadSounds);
        viewRef.current = decodeView(message.view, viewRef.current);
        reconcile(selfMotion, viewRef.current, performance.now());
        setView(viewRef.current);
        // Antes de mirar ou andar, a mira (e o rosto) é a que o servidor conhece:
        // nasce olhando para o lado do time, como antes (be15). Depois, só a
        // daqui vale — uma view atrasada não pode desfazer a mira recém-virada.
        const serverLook = viewRef.current.self.lookAngle;
        if (!aimDecided.current && serverLook !== undefined) {
          aimAngleRef.current = serverLook;
          setAimAngle(serverLook);
        }
      }
    };
    // Conexão caiu (servidor reiniciou, Wi-Fi piscou): volta para a tela inicial e
    // tenta de novo sozinha (reconnecting-socket.ts).
    return connectSocket(withViewDelta(socketUrl()), {
      onSocket: (socket) => (socketRef.current = socket),
      onOpen: () => setConnected(true),
      onMessage,
      // Mesmo caminho de "saiu da sala": tela inicial, sem caverna.
      onClose: () => (setConnected(false), onMessage(new MessageEvent("message", { data: JSON.stringify({ type: "left" }) }))),
    });
  }, [selfMotion, showNotice, playSounds, handleRoom, receiveChat, clearChat]);


  // Botão direito segurado com arma de luneta: mirando (a tela se afasta, anda a 1/3).
  const { scoping, scope, draw, aimSpeed } = useScopeState(send, viewRef);


  // A mira também vai ao servidor (be15), limitada, para os outros verem o rosto virar.
  const aimThrottle = useRef<AimThrottle | null>(null);
  useEffect(() => {
    const throttle = createAimThrottle((angle) => send({ type: "aim", angle }));
    aimThrottle.current = throttle;
    return () => throttle.dispose();
  }, [send]);

  const setAim = useCallback((angle: number) => {
    pointerAimActive.current = true;
    aimDecided.current = true;
    aimAngleRef.current = angle;
    // Só redesenha a tela quando a mira mudou de verdade (1 grau): o mouse manda
    // dezenas de movimentos por segundo e cada um refazia a página inteira.
    setAimAngle((previous) => (angleDifference(previous, angle) < 1 ? previous : angle));
    aimThrottle.current?.aim(angle);
  }, []);

  // Um passo de movimento livre (be15): anda na hora aqui (previsão) e pede ao servidor.
  const move = useCallback((dx: number, dy: number) => {
    if (!pointerAimActive.current) {
      aimDecided.current = true;
      const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
      aimAngleRef.current = angle;
      setAimAngle(angle);
      aimThrottle.current?.aim(angle);
    }
    const view = viewRef.current;
    // Mirando com luneta anda a 1/3 (o servidor faz a mesma conta).
    if (view) send({ type: "move", dx, dy, seq: predictStep(selfMotion, dx, dy, viewSolid(view), performance.now(), speedOf(view) * aimSpeed(view), towerSideVeto(view)) });
  }, [send, selfMotion, aimSpeed]);

  const attack = useCallback((angle = aimAngleRef.current, special = false) => {
    aimThrottle.current?.sentWith(angle);
    send({ type: "attack", angle, special });
  }, [send]);
  const selectSlot = useCallback((slot: number) => send({ type: "selectSlot", slot }), [send]);
  const cycleSlot = useCallback((delta: 1 | -1) => send({ type: "cycleSlot", delta }), [send]);
  const reload = useCallback(() => send({ type: "reload" }), [send]);
  // Loja (be14): o cliente manda só o id do item; o servidor cobra e decide.
  const buyItem = useCallback((item: ShopItemId) => send({ type: "buyItem", item }), [send]);
  const respawn = useCallback(() => send({ type: "respawn" }), [send]);
  const detonate = useCallback(() => send({ type: "detonate" }), [send]);
  // be40: F com o convite de cura: cura o aliado ferido colado.
  const healAlly = useCallback(() => send({ type: "healAlly" }), [send]);

  return {
    selfMotion, send, chat, scoping, scope, draw,
    connected,
    rooms,
    view,
    aimAngle, setAimAngle: setAim,
    error,
    notice, dismissNotice, dryFireId,
    move, attack, selectSlot, cycleSlot, reload, buyItem, detonate, healAlly, respawn,
  };
}
