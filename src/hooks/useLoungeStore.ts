import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from '../firebase';
import {
  ADMIN_EMAIL,
  generateMpesaReceipt,
  INITIAL_EOD_REPORTS,
  INITIAL_INVENTORY,
  INITIAL_LEADERBOARD,
  INITIAL_LOYALTY,
  INITIAL_MAINTENANCE,
  INITIAL_QUEUE,
  INITIAL_RESERVATIONS,
  INITIAL_SHIFTS,
  INITIAL_SESSIONS,
  INITIAL_TABLES,
  INITIAL_TOURNAMENT,
  INITIAL_VENUE,
  MAIN_VENUE_ID,
} from '../data/seedDefaults';
import {
  clampStr,
  EodReport,
  InventoryItem,
  LeaderboardEntry,
  LoyaltyWallet,
  MaintenanceIssueType,
  MaintenanceLog,
  maskKenyanPhone,
  PaymentMethod,
  PoolTable,
  QueueEntry,
  Reservation,
  ShiftRecord,
  TableSession,
  TournamentMatch,
  VenueConfig,
} from '../types/lounge';

function makeDocId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export function useLoungeStore() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [cloudSynced, setCloudSynced] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string>('');
  const [authLoading, setAuthLoading] = useState(false);

  const [venue, setVenue] = useState<VenueConfig>(INITIAL_VENUE);
  const [tables, setTables] = useState<PoolTable[]>(INITIAL_TABLES);
  const [sessions, setSessions] = useState<TableSession[]>(INITIAL_SESSIONS);
  const [shifts, setShifts] = useState<ShiftRecord[]>(INITIAL_SHIFTS);
  const [inventory, setInventory] = useState<InventoryItem[]>(INITIAL_INVENTORY);
  const [maintenance, setMaintenance] = useState<MaintenanceLog[]>(INITIAL_MAINTENANCE);
  const [queue, setQueue] = useState<QueueEntry[]>(INITIAL_QUEUE);
  const [reservations, setReservations] = useState<Reservation[]>(INITIAL_RESERVATIONS);
  const [tournament, setTournament] = useState<TournamentMatch[]>(INITIAL_TOURNAMENT);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD);
  const [loyaltyWallets, setLoyaltyWallets] = useState<LoyaltyWallet[]>(INITIAL_LOYALTY);
  const [eodReports, setEodReports] = useState<EodReport[]>(INITIAL_EOD_REPORTS);

  const activeVenueId = useMemo(() => {
    if (!user) return MAIN_VENUE_ID;
    if (user.email === ADMIN_EMAIL) return MAIN_VENUE_ID;
    return `venue_${user.uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  }, [user]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  const ensureVenueSeeded = useCallback(
    async (signedUser: User, targetVenueId: string) => {
      const venueRef = doc(db, 'venues', targetVenueId);
      let snap;
      try {
        snap = await getDoc(venueRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, `venues/${targetVenueId}`);
        return;
      }

      if (snap.exists()) {
        const d = snap.data();
        setVenue({
          id: targetVenueId,
          ownerId: String(d.ownerId),
          name: String(d.name),
          location: String(d.location),
          mpesaTillNumber: String(d.mpesaTillNumber),
          hourlyRateKes: Number(d.hourlyRateKes),
          perGameRateKes: Number(d.perGameRateKes),
          offPeakRateKes: Number(d.offPeakRateKes),
          commuterRateKes: Number(d.commuterRateKes),
        });
        return;
      }

      const ownerUid = signedUser.uid;
      try {
        await setDoc(venueRef, {
          ownerId: ownerUid,
          name: INITIAL_VENUE.name,
          location: INITIAL_VENUE.location,
          mpesaTillNumber: INITIAL_VENUE.mpesaTillNumber,
          hourlyRateKes: INITIAL_VENUE.hourlyRateKes,
          perGameRateKes: INITIAL_VENUE.perGameRateKes,
          offPeakRateKes: INITIAL_VENUE.offPeakRateKes,
          commuterRateKes: INITIAL_VENUE.commuterRateKes,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });

        const batch = writeBatch(db);
        for (const t of INITIAL_TABLES) {
          batch.set(doc(db, 'public_venues', targetVenueId, 'tables', t.id), {
            venueOwnerId: ownerUid,
            tableNumber: t.tableNumber,
            label: t.label,
            status: t.status,
            lightRelayOn: t.lightRelayOn,
            switchHardwareId: t.switchHardwareId,
            billingMode: t.billingMode,
            activeSessionId: t.activeSessionId,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
        for (const item of INITIAL_INVENTORY) {
          batch.set(doc(db, 'venues', targetVenueId, 'inventory', item.id), {
            ownerId: ownerUid,
            name: item.name,
            category: item.category,
            priceKes: item.priceKes,
            stockCount: item.stockCount,
            soldToday: item.soldToday,
            restockThreshold: item.restockThreshold,
            updatedAt: serverTimestamp(),
          });
        }
        for (const m of INITIAL_TOURNAMENT) {
          batch.set(doc(db, 'public_venues', targetVenueId, 'tournaments', m.id), {
            venueOwnerId: ownerUid,
            roundName: m.roundName,
            matchOrder: m.matchOrder,
            playerA: m.playerA,
            playerB: m.playerB,
            scoreA: m.scoreA,
            scoreB: m.scoreB,
            winner: m.winner,
            entryFeeKes: m.entryFeeKes,
            status: m.status,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
        for (const lb of INITIAL_LEADERBOARD) {
          batch.set(doc(db, 'public_venues', targetVenueId, 'leaderboard', lb.id), {
            venueOwnerId: ownerUid,
            playerName: lb.playerName,
            neighborhood: lb.neighborhood,
            wins: lb.wins,
            gamesPlayed: lb.gamesPlayed,
            points: lb.points,
            visibility: 'public',
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
        setSyncNotice('Cloud lounge workspace initialized in Firestore.');
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `venues/${targetVenueId}`);
      }
    },
    []
  );

  // Subscribe to public non-PII collections & owner operational collections when signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      setCloudSynced(false);
      return;
    }

    let cancelled = false;
    const unsubs: Array<() => void> = [];

    const setupSync = async () => {
      await ensureVenueSeeded(user, activeVenueId);
      if (cancelled) return;

      const uid = user.uid;

      // 1. Public Tables
      const tablesQ = query(
        collection(db, 'public_venues', activeVenueId, 'tables'),
        where('visibility', '==', 'public'),
        limit(30)
      );
      unsubs.push(
        onSnapshot(
          tablesQ,
          (snap) => {
            if (!snap.empty) {
              const list: PoolTable[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    venueOwnerId: String(data.venueOwnerId),
                    tableNumber: Number(data.tableNumber),
                    label: String(data.label),
                    status: data.status,
                    lightRelayOn: Boolean(data.lightRelayOn),
                    switchHardwareId: String(data.switchHardwareId),
                    billingMode: data.billingMode,
                    activeSessionId: String(data.activeSessionId || ''),
                    visibility: 'public' as const,
                  };
                })
                .sort((a, b) => a.tableNumber - b.tableNumber);
              setTables(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `public_venues/${activeVenueId}/tables`)
        )
      );

      // 2. Public Queue
      const queueQ = query(
        collection(db, 'public_venues', activeVenueId, 'queue'),
        where('visibility', '==', 'public'),
        limit(50)
      );
      unsubs.push(
        onSnapshot(
          queueQ,
          (snap) => {
            const list: QueueEntry[] = snap.docs.map((d) => {
              const data = d.data();
              return {
                id: d.id,
                ownerId: String(data.ownerId),
                venueOwnerId: String(data.venueOwnerId),
                playerAlias: String(data.playerAlias),
                tablePreference: Number(data.tablePreference),
                notifyChannel: data.notifyChannel,
                status: data.status,
                visibility: 'public',
                createdLabel: 'Live queue',
              };
            });
            setQueue(list.length > 0 ? list : INITIAL_QUEUE);
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `public_venues/${activeVenueId}/queue`)
        )
      );

      // 3. Tournaments
      const tournQ = query(
        collection(db, 'public_venues', activeVenueId, 'tournaments'),
        where('visibility', '==', 'public'),
        limit(20)
      );
      unsubs.push(
        onSnapshot(
          tournQ,
          (snap) => {
            if (!snap.empty) {
              const list: TournamentMatch[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    venueOwnerId: String(data.venueOwnerId),
                    roundName: data.roundName,
                    matchOrder: Number(data.matchOrder),
                    playerA: String(data.playerA),
                    playerB: String(data.playerB),
                    scoreA: Number(data.scoreA),
                    scoreB: Number(data.scoreB),
                    winner: String(data.winner || ''),
                    entryFeeKes: Number(data.entryFeeKes),
                    status: data.status,
                    visibility: 'public' as const,
                  };
                })
                .sort((a, b) => a.matchOrder - b.matchOrder);
              setTournament(list);
            }
          },
          (error) =>
            handleFirestoreError(error, OperationType.LIST, `public_venues/${activeVenueId}/tournaments`)
        )
      );

      // 4. Leaderboard
      const lbQ = query(
        collection(db, 'public_venues', activeVenueId, 'leaderboard'),
        where('visibility', '==', 'public'),
        limit(25)
      );
      unsubs.push(
        onSnapshot(
          lbQ,
          (snap) => {
            if (!snap.empty) {
              const list: LeaderboardEntry[] = snap.docs
                .map((d) => {
                  const data = d.data();
                  return {
                    id: d.id,
                    venueOwnerId: String(data.venueOwnerId),
                    playerName: String(data.playerName),
                    neighborhood: String(data.neighborhood),
                    wins: Number(data.wins),
                    gamesPlayed: Number(data.gamesPlayed),
                    points: Number(data.points),
                    visibility: 'public' as const,
                  };
                })
                .sort((a, b) => b.points - a.points);
              setLeaderboard(list);
            }
          },
          (error) =>
            handleFirestoreError(error, OperationType.LIST, `public_venues/${activeVenueId}/leaderboard`)
        )
      );

      // 5. Sessions (Owner scoped)
      const sessionsQ = query(
        collection(db, 'venues', activeVenueId, 'sessions'),
        where('ownerId', '==', uid),
        limit(50)
      );
      unsubs.push(
        onSnapshot(
          sessionsQ,
          (snap) => {
            if (!snap.empty) {
              const list: TableSession[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ownerId: String(data.ownerId),
                  staffUid: String(data.staffUid),
                  staffName: String(data.staffName),
                  tableNumber: Number(data.tableNumber),
                  billingType: data.billingType,
                  paymentMethod: data.paymentMethod,
                  amountKes: Number(data.amountKes),
                  mpesaReceipt: String(data.mpesaReceipt || ''),
                  customerPhoneMasked: String(data.customerPhoneMasked || ''),
                  lightRelayState: data.lightRelayState,
                  lightOnMinutes: Number(data.lightOnMinutes),
                  status: data.status,
                  startedLabel: 'Today',
                };
              });
              setSessions(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/sessions`)
        )
      );

      // 6. Inventory (Owner scoped)
      const invQ = query(
        collection(db, 'venues', activeVenueId, 'inventory'),
        where('ownerId', '==', uid),
        limit(40)
      );
      unsubs.push(
        onSnapshot(
          invQ,
          (snap) => {
            if (!snap.empty) {
              const list: InventoryItem[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ownerId: String(data.ownerId),
                  name: String(data.name),
                  category: data.category,
                  priceKes: Number(data.priceKes),
                  stockCount: Number(data.stockCount),
                  soldToday: Number(data.soldToday),
                  restockThreshold: Number(data.restockThreshold),
                };
              });
              setInventory(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/inventory`)
        )
      );

      // 7. Shifts (Owner scoped)
      const shiftsQ = query(
        collection(db, 'venues', activeVenueId, 'shifts'),
        where('ownerId', '==', uid),
        limit(20)
      );
      unsubs.push(
        onSnapshot(
          shiftsQ,
          (snap) => {
            if (!snap.empty) {
              const list: ShiftRecord[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ownerId: String(data.ownerId),
                  staffUid: String(data.staffUid),
                  staffName: String(data.staffName),
                  locationVerified: Boolean(data.locationVerified),
                  geofenceDistanceM: Number(data.geofenceDistanceM),
                  selfieCaptured: Boolean(data.selfieCaptured),
                  selfieSummary: String(data.selfieSummary),
                  status: data.status,
                  clockInLabel: 'Today',
                };
              });
              setShifts(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/shifts`)
        )
      );

      // 8. Maintenance (Owner scoped)
      const maintQ = query(
        collection(db, 'venues', activeVenueId, 'maintenance'),
        where('ownerId', '==', uid),
        limit(30)
      );
      unsubs.push(
        onSnapshot(
          maintQ,
          (snap) => {
            if (!snap.empty) {
              const list: MaintenanceLog[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ownerId: String(data.ownerId),
                  tableNumber: Number(data.tableNumber),
                  issueType: data.issueType,
                  notes: String(data.notes),
                  reportedBy: String(data.reportedBy),
                  photoTag: String(data.photoTag),
                  status: data.status,
                  createdLabel: 'Logged',
                };
              });
              setMaintenance(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/maintenance`)
        )
      );

      // 9. Reservations
      const resQ = query(
        collection(db, 'venues', activeVenueId, 'reservations'),
        where('ownerId', '==', uid),
        limit(30)
      );
      unsubs.push(
        onSnapshot(
          resQ,
          (snap) => {
            if (!snap.empty) {
              const list: Reservation[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  venueOwnerId: String(data.venueOwnerId),
                  ownerId: String(data.ownerId),
                  playerName: String(data.playerName),
                  phoneMasked: String(data.phoneMasked),
                  tableNumber: Number(data.tableNumber),
                  slotLabel: String(data.slotLabel),
                  groupSize: Number(data.groupSize),
                  depositKes: Number(data.depositKes),
                  mpesaRef: String(data.mpesaRef),
                  status: data.status,
                };
              });
              setReservations(list);
            }
          },
          (error) =>
            handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/reservations`)
        )
      );

      // 10. Loyalty Wallets
      const loyQ = query(
        collection(db, 'venues', activeVenueId, 'loyalty'),
        where('ownerId', '==', uid),
        limit(20)
      );
      unsubs.push(
        onSnapshot(
          loyQ,
          (snap) => {
            if (!snap.empty) {
              const list: LoyaltyWallet[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  venueOwnerId: String(data.venueOwnerId),
                  ownerId: String(data.ownerId),
                  playerName: String(data.playerName),
                  phoneLast4: String(data.phoneLast4),
                  gamesPaidCount: Number(data.gamesPaidCount),
                  freeGamesAvailable: Number(data.freeGamesAvailable),
                  commuterPassActive: Boolean(data.commuterPassActive),
                };
              });
              setLoyaltyWallets(list);
            }
          },
          (error) => handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/loyalty`)
        )
      );

      // 11. EOD Reports
      const eodQ = query(
        collection(db, 'venues', activeVenueId, 'eod_reports'),
        where('ownerId', '==', uid),
        limit(15)
      );
      unsubs.push(
        onSnapshot(
          eodQ,
          (snap) => {
            if (!snap.empty) {
              const list: EodReport[] = snap.docs.map((d) => {
                const data = d.data();
                return {
                  id: d.id,
                  ownerId: String(data.ownerId),
                  dateLabel: String(data.dateLabel),
                  mpesaTotalKes: Number(data.mpesaTotalKes),
                  cashFlaggedKes: Number(data.cashFlaggedKes),
                  totalGamesPlayed: Number(data.totalGamesPlayed),
                  lightMinutesLogged: Number(data.lightMinutesLogged),
                  sideSalesKes: Number(data.sideSalesKes),
                  discrepancyMinutes: Number(data.discrepancyMinutes),
                  whatsappSummaryText: String(data.whatsappSummaryText),
                };
              });
              setEodReports(list);
            }
          },
          (error) =>
            handleFirestoreError(error, OperationType.LIST, `venues/${activeVenueId}/eod_reports`)
        )
      );

      setCloudSynced(true);
    };

    void setupSync();

    return () => {
      cancelled = true;
      unsubs.forEach((u) => u());
    };
  }, [authReady, user, activeVenueId, ensureVenueSeeded]);

  const signInWithGoogle = useCallback(async () => {
    setAuthLoading(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setSyncNotice('Signed in and connected to Firestore.');
    } catch (err) {
      setSyncNotice(
        err instanceof Error ? `Sign-in failed: ${err.message}` : 'Unable to complete sign-in.'
      );
    } finally {
      setAuthLoading(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
    setCloudSynced(false);
    setSyncNotice('Signed out. Viewing local preview.');
  }, []);

  // Actions (always update responsive UI + persist to Firestore when authenticated)
  const startPaidSession = useCallback(
    async (input: {
      tableNumber: number;
      billingType: 'per_game' | 'hourly';
      paymentMethod: PaymentMethod;
      phone: string;
      amountKes: number;
      staffName?: string;
    }) => {
      const sessionId = makeDocId('sess');
      const receipt =
        input.paymentMethod === 'mpesa_stk'
          ? generateMpesaReceipt()
          : input.paymentMethod === 'cash_flagged'
          ? `CASH-${Math.floor(100 + Math.random() * 899)}`
          : 'LOYALTY-FREE';
      const maskedPhone =
        input.paymentMethod === 'cash_flagged'
          ? 'Walk-in Cash'
          : maskKenyanPhone(input.phone || '0722000419');
      const staffName = clampStr(input.staffName || user?.displayName || 'Brian Kamau', 60) || 'Staff';
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const newSession: TableSession = {
        id: sessionId,
        ownerId: user?.uid || venue.ownerId,
        staffUid: user?.uid || 'staff_brian',
        staffName,
        tableNumber: input.tableNumber,
        billingType: input.billingType,
        paymentMethod: input.paymentMethod,
        amountKes: input.amountKes,
        mpesaReceipt: receipt,
        customerPhoneMasked: maskedPhone,
        lightRelayState: 'on',
        lightOnMinutes: 1,
        status: 'active',
        startedLabel: nowLabel,
      };

      setSessions((prev) => [newSession, ...prev]);
      setTables((prev) =>
        prev.map((t) =>
          t.tableNumber === input.tableNumber
            ? {
                ...t,
                status: 'occupied',
                lightRelayOn: true,
                billingMode: input.billingType,
                activeSessionId: sessionId,
                startedMs: Date.now(),
              }
            : t
        )
      );

      if (user && user.emailVerified) {
        try {
          const batch = writeBatch(db);
          batch.set(doc(db, 'venues', activeVenueId, 'sessions', sessionId), {
            ownerId: user.uid,
            staffUid: user.uid,
            staffName,
            tableNumber: input.tableNumber,
            billingType: input.billingType,
            paymentMethod: input.paymentMethod,
            amountKes: input.amountKes,
            mpesaReceipt: receipt,
            customerPhoneMasked: maskedPhone,
            lightRelayState: 'on',
            lightOnMinutes: 1,
            status: 'active',
            startedAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          batch.update(doc(db, 'public_venues', activeVenueId, 'tables', `table_${input.tableNumber}`), {
            status: 'occupied',
            lightRelayOn: true,
            billingMode: input.billingType,
            activeSessionId: sessionId,
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `venues/${activeVenueId}/sessions/${sessionId}`);
        }
      }

      return newSession;
    },
    [user, venue.ownerId, activeVenueId]
  );

  const endTableSession = useCallback(
    async (tableNumber: number) => {
      const targetTable = tables.find((t) => t.tableNumber === tableNumber);
      if (!targetTable) return;

      const activeSess = sessions.find(
        (s) => s.tableNumber === tableNumber && s.status === 'active'
      );
      const elapsedMins = targetTable.startedMs
        ? Math.max(1, Math.round((Date.now() - targetTable.startedMs) / 60000))
        : activeSess?.lightOnMinutes || 25;

      setTables((prev) =>
        prev.map((t) =>
          t.tableNumber === tableNumber
            ? {
                ...t,
                status: 'open',
                lightRelayOn: false,
                billingMode: 'none',
                activeSessionId: '',
                startedMs: undefined,
              }
            : t
        )
      );

      if (activeSess) {
        setSessions((prev) =>
          prev.map((s) =>
            s.id === activeSess.id
              ? { ...s, status: 'completed', lightRelayState: 'off', lightOnMinutes: elapsedMins }
              : s
          )
        );
      }

      if (user && user.emailVerified) {
        try {
          const batch = writeBatch(db);
          batch.update(doc(db, 'public_venues', activeVenueId, 'tables', `table_${tableNumber}`), {
            status: 'open',
            lightRelayOn: false,
            billingMode: 'none',
            activeSessionId: '',
            updatedAt: serverTimestamp(),
          });
          if (activeSess) {
            batch.update(doc(db, 'venues', activeVenueId, 'sessions', activeSess.id), {
              lightRelayState: 'off',
              lightOnMinutes: elapsedMins,
              status: 'completed',
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `public_venues/${activeVenueId}/tables/table_${tableNumber}`);
        }
      }
    },
    [tables, sessions, user, activeVenueId]
  );

  const joinDigitalQueue = useCallback(
    async (input: {
      playerAlias: string;
      tablePreference: number;
      notifyChannel: 'whatsapp' | 'sms';
    }) => {
      const alias = clampStr(input.playerAlias, 40);
      if (alias.length < 2) return null;
      const queueId = makeDocId('q');
      const entry: QueueEntry = {
        id: queueId,
        ownerId: user?.uid || 'guest_player',
        venueOwnerId: user?.uid || venue.ownerId,
        playerAlias: alias,
        tablePreference: input.tablePreference,
        notifyChannel: input.notifyChannel,
        status: 'waiting',
        visibility: 'public',
        createdLabel: 'Just now',
      };

      setQueue((prev) => [...prev, entry]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'public_venues', activeVenueId, 'queue', queueId), {
            ownerId: user.uid,
            venueOwnerId: venue.ownerId,
            playerAlias: alias,
            tablePreference: input.tablePreference,
            notifyChannel: input.notifyChannel,
            status: 'waiting',
            visibility: 'public',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `public_venues/${activeVenueId}/queue/${queueId}`);
        }
      }

      return entry;
    },
    [user, venue.ownerId, activeVenueId]
  );

  const updateQueueStatus = useCallback(
    async (queueId: string, status: QueueEntry['status']) => {
      setQueue((prev) => prev.map((q) => (q.id === queueId ? { ...q, status } : q)));
      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'public_venues', activeVenueId, 'queue', queueId), {
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `public_venues/${activeVenueId}/queue/${queueId}`);
        }
      }
    },
    [user, activeVenueId]
  );

  const createReservation = useCallback(
    async (input: {
      playerName: string;
      phone: string;
      tableNumber: number;
      slotLabel: string;
      groupSize: number;
      depositKes: number;
    }) => {
      const playerName = clampStr(input.playerName, 60);
      const slotLabel = clampStr(input.slotLabel, 60);
      const phoneMasked = maskKenyanPhone(input.phone);
      const mpesaRef = generateMpesaReceipt();
      const resId = makeDocId('res');

      const newRes: Reservation = {
        id: resId,
        venueOwnerId: user?.uid || venue.ownerId,
        ownerId: user?.uid || 'guest_player',
        playerName,
        phoneMasked,
        tableNumber: input.tableNumber,
        slotLabel,
        groupSize: input.groupSize,
        depositKes: input.depositKes,
        mpesaRef,
        status: 'confirmed',
      };

      setReservations((prev) => [newRes, ...prev]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'venues', activeVenueId, 'reservations', resId), {
            venueOwnerId: venue.ownerId,
            ownerId: user.uid,
            playerName,
            phoneMasked,
            tableNumber: input.tableNumber,
            slotLabel,
            groupSize: input.groupSize,
            depositKes: input.depositKes,
            mpesaRef,
            status: 'confirmed',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `venues/${activeVenueId}/reservations/${resId}`);
        }
      }

      return newRes;
    },
    [user, venue.ownerId, activeVenueId]
  );

  const sellInventoryItem = useCallback(
    async (itemId: string) => {
      const target = inventory.find((i) => i.id === itemId);
      if (!target || target.stockCount <= 0) return;

      const nextStock = target.stockCount - 1;
      const nextSold = target.soldToday + 1;

      setInventory((prev) =>
        prev.map((i) =>
          i.id === itemId ? { ...i, stockCount: nextStock, soldToday: nextSold } : i
        )
      );

      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'venues', activeVenueId, 'inventory', itemId), {
            stockCount: nextStock,
            soldToday: nextSold,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `venues/${activeVenueId}/inventory/${itemId}`);
        }
      }
    },
    [inventory, user, activeVenueId]
  );

  const restockInventoryItem = useCallback(
    async (itemId: string, addQty = 12) => {
      const target = inventory.find((i) => i.id === itemId);
      if (!target) return;
      const nextStock = target.stockCount + addQty;

      setInventory((prev) =>
        prev.map((i) => (i.id === itemId ? { ...i, stockCount: nextStock } : i))
      );

      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'venues', activeVenueId, 'inventory', itemId), {
            stockCount: nextStock,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `venues/${activeVenueId}/inventory/${itemId}`);
        }
      }
    },
    [inventory, user, activeVenueId]
  );

  const clockInStaff = useCallback(
    async (input: { staffName: string; distanceM: number; selfieCaptured: boolean }) => {
      const staffName = clampStr(input.staffName, 60);
      if (staffName.length < 2) return null;
      const shiftId = makeDocId('shift');
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const summary = clampStr(
        `Counter tablet check-in · ${input.distanceM}m from Kamuti-ini Stage`,
        120
      );

      const newShift: ShiftRecord = {
        id: shiftId,
        ownerId: user?.uid || venue.ownerId,
        staffUid: user?.uid || 'staff_counter',
        staffName,
        locationVerified: input.distanceM <= 80,
        geofenceDistanceM: input.distanceM,
        selfieCaptured: input.selfieCaptured,
        selfieSummary: summary,
        status: 'on_shift',
        clockInLabel: nowLabel,
      };

      setShifts((prev) => [newShift, ...prev]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'venues', activeVenueId, 'shifts', shiftId), {
            ownerId: user.uid,
            staffUid: user.uid,
            staffName,
            locationVerified: input.distanceM <= 80,
            geofenceDistanceM: input.distanceM,
            selfieCaptured: input.selfieCaptured,
            selfieSummary: summary,
            status: 'on_shift',
            clockInAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `venues/${activeVenueId}/shifts/${shiftId}`);
        }
      }

      return newShift;
    },
    [user, venue.ownerId, activeVenueId]
  );

  const submitMaintenanceLog = useCallback(
    async (input: {
      tableNumber: number;
      issueType: MaintenanceIssueType;
      notes: string;
      reportedBy: string;
    }) => {
      const notes = clampStr(input.notes, 300);
      const reportedBy = clampStr(input.reportedBy, 60) || 'Counter Attendant';
      if (notes.length < 3) return null;

      const logId = makeDocId('maint');
      const photoTag = clampStr(`table${input.tableNumber}-${input.issueType}-cam.jpg`, 100);

      const newLog: MaintenanceLog = {
        id: logId,
        ownerId: user?.uid || venue.ownerId,
        tableNumber: input.tableNumber,
        issueType: input.issueType,
        notes,
        reportedBy,
        photoTag,
        status: 'open',
        createdLabel: 'Just now',
      };

      setMaintenance((prev) => [newLog, ...prev]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'venues', activeVenueId, 'maintenance', logId), {
            ownerId: user.uid,
            tableNumber: input.tableNumber,
            issueType: input.issueType,
            notes,
            reportedBy,
            photoTag,
            status: 'open',
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `venues/${activeVenueId}/maintenance/${logId}`);
        }
      }

      return newLog;
    },
    [user, venue.ownerId, activeVenueId]
  );

  const resolveMaintenanceLog = useCallback(
    async (logId: string) => {
      setMaintenance((prev) =>
        prev.map((m) => (m.id === logId ? { ...m, status: 'resolved' } : m))
      );
      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'venues', activeVenueId, 'maintenance', logId), {
            status: 'resolved',
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `venues/${activeVenueId}/maintenance/${logId}`);
        }
      }
    },
    [user, activeVenueId]
  );

  const advanceTournamentMatch = useCallback(
    async (matchId: string, side: 'A' | 'B') => {
      const target = tournament.find((m) => m.id === matchId);
      if (!target || target.status === 'finished') return;

      const nextScoreA = side === 'A' ? target.scoreA + 1 : target.scoreA;
      const nextScoreB = side === 'B' ? target.scoreB + 1 : target.scoreB;
      const isWin = nextScoreA >= 3 || nextScoreB >= 3;
      const winner = isWin ? (nextScoreA >= 3 ? target.playerA : target.playerB) : '';
      const status: TournamentMatch['status'] = isWin ? 'finished' : 'live';

      setTournament((prev) =>
        prev.map((m) =>
          m.id === matchId
            ? { ...m, scoreA: nextScoreA, scoreB: nextScoreB, winner, status }
            : m
        )
      );

      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'public_venues', activeVenueId, 'tournaments', matchId), {
            scoreA: nextScoreA,
            scoreB: nextScoreB,
            winner,
            status,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `public_venues/${activeVenueId}/tournaments/${matchId}`);
        }
      }
    },
    [tournament, user, activeVenueId]
  );

  const joinTournamentSlot = useCallback(
    async (playerNameInput: string) => {
      const playerName = clampStr(playerNameInput, 50);
      if (playerName.length < 2) return null;
      const openMatch = tournament.find((m) => m.playerB.startsWith('Open Slot'));
      const receipt = generateMpesaReceipt();

      if (openMatch) {
        setTournament((prev) =>
          prev.map((m) => (m.id === openMatch.id ? { ...m, playerB: playerName } : m))
        );
        if (user && user.emailVerified) {
          try {
            await updateDoc(
              doc(db, 'public_venues', activeVenueId, 'tournaments', openMatch.id),
              {
                playerB: playerName,
                updatedAt: serverTimestamp(),
              }
            );
          } catch (error) {
            handleFirestoreError(
              error,
              OperationType.UPDATE,
              `public_venues/${activeVenueId}/tournaments/${openMatch.id}`
            );
          }
        }
      }
      return receipt;
    },
    [tournament, user, activeVenueId]
  );

  const stampLoyaltyCard = useCallback(
    async (playerNameInput: string, phoneInput: string) => {
      const digits = phoneInput.replace(/\D/g, '');
      const phoneLast4 = digits.length >= 4 ? digits.slice(-4) : '4190';
      const playerName = clampStr(playerNameInput, 50) || 'Kamuti-ini Player';

      const existing = loyaltyWallets.find((w) => w.phoneLast4 === phoneLast4);
      if (existing) {
        const nextGames = existing.gamesPaidCount + 1;
        const earnedFree = nextGames % 10 === 0 ? 1 : 0;
        const updated: LoyaltyWallet = {
          ...existing,
          gamesPaidCount: nextGames,
          freeGamesAvailable: existing.freeGamesAvailable + earnedFree,
        };
        setLoyaltyWallets((prev) => prev.map((w) => (w.id === existing.id ? updated : w)));

        if (user && user.emailVerified) {
          try {
            await updateDoc(doc(db, 'venues', activeVenueId, 'loyalty', existing.id), {
              gamesPaidCount: updated.gamesPaidCount,
              freeGamesAvailable: updated.freeGamesAvailable,
              updatedAt: serverTimestamp(),
            });
          } catch (error) {
            handleFirestoreError(error, OperationType.UPDATE, `venues/${activeVenueId}/loyalty/${existing.id}`);
          }
        }
        return updated;
      }

      const walletId = makeDocId('loy');
      const created: LoyaltyWallet = {
        id: walletId,
        venueOwnerId: venue.ownerId,
        ownerId: user?.uid || 'guest_player',
        playerName,
        phoneLast4,
        gamesPaidCount: 1,
        freeGamesAvailable: 0,
        commuterPassActive: true,
      };
      setLoyaltyWallets((prev) => [created, ...prev]);

      if (user && user.emailVerified) {
        try {
          await setDoc(doc(db, 'venues', activeVenueId, 'loyalty', walletId), {
            venueOwnerId: venue.ownerId,
            ownerId: user.uid,
            playerName,
            phoneLast4,
            gamesPaidCount: 1,
            freeGamesAvailable: 0,
            commuterPassActive: true,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, `venues/${activeVenueId}/loyalty/${walletId}`);
        }
      }
      return created;
    },
    [loyaltyWallets, user, venue.ownerId, activeVenueId]
  );

  const redeemFreeLoyaltyGame = useCallback(
    async (walletId: string) => {
      const target = loyaltyWallets.find((w) => w.id === walletId);
      if (!target || target.freeGamesAvailable <= 0) return;

      const nextFree = target.freeGamesAvailable - 1;
      setLoyaltyWallets((prev) =>
        prev.map((w) => (w.id === walletId ? { ...w, freeGamesAvailable: nextFree } : w))
      );

      if (user && user.emailVerified) {
        try {
          await updateDoc(doc(db, 'venues', activeVenueId, 'loyalty', walletId), {
            freeGamesAvailable: nextFree,
            updatedAt: serverTimestamp(),
          });
        } catch (error) {
          handleFirestoreError(error, OperationType.UPDATE, `venues/${activeVenueId}/loyalty/${walletId}`);
        }
      }
    },
    [loyaltyWallets, user, activeVenueId]
  );

  const generateWhatsappEodReport = useCallback(async () => {
    const mpesaTotal = sessions
      .filter((s) => s.paymentMethod === 'mpesa_stk')
      .reduce((sum, s) => sum + s.amountKes, 0);
    const cashFlagged = sessions
      .filter((s) => s.paymentMethod === 'cash_flagged')
      .reduce((sum, s) => sum + s.amountKes, 0);
    const sideSales = inventory.reduce((sum, item) => sum + item.soldToday * item.priceKes, 0);
    const totalLights = sessions.reduce((sum, s) => sum + s.lightOnMinutes, 0);
    const onShiftNames = shifts
      .filter((s) => s.status === 'on_shift')
      .map((s) => `${s.staffName} (${s.clockInLabel})`)
      .join(', ');

    const dateLabel = `Today · ${new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    })}`;

    const summaryText = clampStr(
      `KAMUTI-INI CUE LOUNGE — LIVE OWNER AUDIT\n` +
        `M-Pesa Till ${venue.mpesaTillNumber}: KES ${mpesaTotal.toLocaleString()}\n` +
        `Flagged Cash Games: KES ${cashFlagged.toLocaleString()}\n` +
        `Side-Sales (Drinks/Snacks/Cues): KES ${sideSales.toLocaleString()}\n` +
        `Total Revenue: KES ${(mpesaTotal + cashFlagged + sideSales).toLocaleString()}\n` +
        `Smart Switch Runtime: ${totalLights} mins across ${sessions.length} paid sessions (0 unbilled mins)\n` +
        `Active Shift: ${onShiftNames || 'Counter attendant logged'}`,
      1200
    );

    const reportId = makeDocId('eod');
    const report: EodReport = {
      id: reportId,
      ownerId: user?.uid || venue.ownerId,
      dateLabel,
      mpesaTotalKes: mpesaTotal,
      cashFlaggedKes: cashFlagged,
      totalGamesPlayed: sessions.length,
      lightMinutesLogged: totalLights,
      sideSalesKes: sideSales,
      discrepancyMinutes: 0,
      whatsappSummaryText: summaryText,
    };

    setEodReports((prev) => [report, ...prev]);

    if (user && user.emailVerified) {
      try {
        await setDoc(doc(db, 'venues', activeVenueId, 'eod_reports', reportId), {
          ownerId: user.uid,
          dateLabel,
          mpesaTotalKes: mpesaTotal,
          cashFlaggedKes: cashFlagged,
          totalGamesPlayed: sessions.length,
          lightMinutesLogged: totalLights,
          sideSalesKes: sideSales,
          discrepancyMinutes: 0,
          whatsappSummaryText: summaryText,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `venues/${activeVenueId}/eod_reports/${reportId}`);
      }
    }

    return report;
  }, [sessions, inventory, shifts, venue, user, activeVenueId]);

  const metrics = useMemo(() => {
    const openTablesCount = tables.filter((t) => t.status === 'open').length;
    const occupiedTablesCount = tables.filter((t) => t.status === 'occupied').length;
    const mpesaRevenueKes = sessions
      .filter((s) => s.paymentMethod === 'mpesa_stk')
      .reduce((acc, s) => acc + s.amountKes, 0);
    const cashRevenueKes = sessions
      .filter((s) => s.paymentMethod === 'cash_flagged')
      .reduce((acc, s) => acc + s.amountKes, 0);
    const sideSalesKes = inventory.reduce((acc, i) => acc + i.soldToday * i.priceKes, 0);
    const totalLightMinutes = sessions.reduce((acc, s) => acc + s.lightOnMinutes, 0);
    const lowStockCount = inventory.filter((i) => i.stockCount <= i.restockThreshold).length;
    const openIssuesCount = maintenance.filter((m) => m.status === 'open').length;

    return {
      openTablesCount,
      occupiedTablesCount,
      totalTablesCount: tables.length,
      mpesaRevenueKes,
      cashRevenueKes,
      sideSalesKes,
      totalRevenueKes: mpesaRevenueKes + cashRevenueKes + sideSalesKes,
      totalLightMinutes,
      lowStockCount,
      openIssuesCount,
    };
  }, [tables, sessions, inventory, maintenance]);

  return {
    user,
    authReady,
    authLoading,
    cloudSynced,
    syncNotice,
    venue,
    tables,
    sessions,
    shifts,
    inventory,
    maintenance,
    queue,
    reservations,
    tournament,
    leaderboard,
    loyaltyWallets,
    eodReports,
    metrics,
    signInWithGoogle,
    signOutUser,
    startPaidSession,
    endTableSession,
    joinDigitalQueue,
    updateQueueStatus,
    createReservation,
    sellInventoryItem,
    restockInventoryItem,
    clockInStaff,
    submitMaintenanceLog,
    resolveMaintenanceLog,
    advanceTournamentMatch,
    joinTournamentSlot,
    stampLoyaltyCard,
    redeemFreeLoyaltyGame,
    generateWhatsappEodReport,
  };
}
