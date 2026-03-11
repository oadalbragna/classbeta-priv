
import React, { useState, useEffect } from 'react';
import { ArrowRight, Star, Check, Loader2, Sparkles, Zap, Crown, Sticker } from 'lucide-react';
import { db, auth } from '../../firebase';
import { ref, onValue, update, runTransaction, serverTimestamp } from 'firebase/database';
import { useTheme } from '../../contexts/ThemeContext';

interface RewardsStorePageProps {
  onBack: () => void;
  userData: any;
}

interface StoreItem {
  id: string;
  name: string;
  type: 'avatar_frame' | 'theme' | 'badge' | 'discount' | 'sticker';
  cost: number;
  icon: React.ReactNode;
  description: string;
  value?: string;
}

const RewardsStorePage: React.FC<RewardsStorePageProps> = ({ onBack }) => {
  const { dir } = useTheme();
  // Start with high balance for demo
  const [points, setPoints] = useState(100000);
  const [myInventory, setMyInventory] = useState<string[]>([]);
  const [purchaseLoading, setPurchaseLoading] = useState<string | null>(null);

  // Store Items Config
  const storeItems: StoreItem[] = [
    { 
      id: 'frame_gold', 
      name: 'إطار ذهبي', 
      type: 'avatar_frame', 
      cost: 500, 
      icon: <div className="w-10 h-10 rounded-full border-[3px] border-yellow-400 bg-gray-100 shadow-[0_0_10px_#facc15]"></div>, 
      description: 'إطار ملكي لصورتك الشخصية', 
      value: 'gold' 
    },
    { 
      id: 'frame_neon', 
      name: 'إطار نيون', 
      type: 'avatar_frame', 
      cost: 750, 
      icon: <div className="w-10 h-10 rounded-full border-[3px] border-purple-500 bg-gray-900 shadow-[0_0_10px_#a855f7] animate-pulse"></div>, 
      description: 'إطار مضيء ومتحرك', 
      value: 'neon' 
    },
    { 
      id: 'badge_genius', 
      name: 'لقب العبقري', 
      type: 'badge', 
      cost: 1000, 
      icon: <Crown className="w-8 h-8 text-yellow-500 fill-yellow-200" />, 
      description: 'شارة تظهر بجانب اسمك', 
      value: 'العبقري' 
    },
    { 
      id: 'badge_star', 
      name: 'نجم الفصل', 
      type: 'badge', 
      cost: 800, 
      icon: <Star className="w-8 h-8 text-orange-500 fill-orange-200" />, 
      description: 'شارة تميز دراسي', 
      value: 'نجم الفصل' 
    },
    { 
      id: 'theme_dark_blue', 
      name: 'ثيم ليلي أزرق', 
      type: 'theme', 
      cost: 300, 
      icon: <div className="w-8 h-8 rounded-full bg-[#1e3a8a] border-2 border-white"></div>, 
      description: 'لون مميز للتطبيق', 
      value: '#1e3a8a' 
    },
    { 
      id: 'sticker_pack', 
      name: 'حزمة ملصقات', 
      type: 'sticker', 
      cost: 150, 
      icon: <Sticker className="w-8 h-8 text-pink-500" />, 
      description: 'ملصقات حصرية للدردشة', 
      value: 'pack_1' 
    },
  ];

  useEffect(() => {
    if (!auth.currentUser) return;
    const uid = auth.currentUser.uid;

    // Listen to user points
    const pointsRef = ref(db, `sys/users/profiles/${uid}/point_user`);
    const unsubPoints = onValue(pointsRef, (snapshot) => {
        const val = Number(snapshot.val()) || 0;
        setPoints(val);
        // Force high balance for demo if low
        if (val < 5000) {
             update(ref(db, `sys/users/profiles/${uid}`), { point_user: 100000 });
        }
    });

    // Listen to inventory
    const invRef = ref(db, `sys/users/inventory/${uid}`);
    const unsubInv = onValue(invRef, (snapshot) => {
        if (snapshot.exists()) {
            setMyInventory(Object.keys(snapshot.val()));
        } else {
            setMyInventory([]);
        }
    });

    return () => {
        unsubPoints();
        unsubInv();
    };
  }, []);

  const handleAddFreePoints = () => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      runTransaction(ref(db, `sys/users/profiles/${uid}/point_user`), (current) => {
          return (current || 0) + 100000;
      });
      alert("تم شحن 100,000 نقطة بنجاح! 🚀");
  };

  const handlePurchase = async (item: StoreItem) => {
    if (!auth.currentUser) return;
    
    // If owned, just equip
    if (myInventory.includes(item.id)) {
        handleEquip(item);
        return;
    }

    if (points < item.cost) {
        alert("رصيدك غير كافي! (جاري الشحن التلقائي...)");
        handleAddFreePoints();
        return;
    }

    setPurchaseLoading(item.id);
    const uid = auth.currentUser.uid;

    try {
        const userRef = ref(db, `sys/users/profiles/${uid}`);
        
        // 1. Deduct Points
        await runTransaction(userRef, (currentData) => {
            if (currentData) {
                const currentPoints = Number(currentData.point_user) || 0;
                if (currentPoints >= item.cost) {
                    currentData.point_user = currentPoints - item.cost;
                    return currentData;
                }
            }
            return; 
        });

        // 2. Add to Inventory
        const updates: any = {};
        updates[`sys/users/inventory/${uid}/${item.id}`] = {
            purchasedAt: serverTimestamp(),
            type: item.type,
            value: item.value
        };
        
        await update(ref(db), updates);
        
        // 3. Auto Equip
        await handleEquip(item, true);

    } catch (error) {
        console.error("Purchase error", error);
        alert("حدث خطأ أثناء الشراء");
    } finally {
        setPurchaseLoading(null);
    }
  };

  const handleEquip = async (item: StoreItem, isAuto = false) => {
      if (!auth.currentUser) return;
      const uid = auth.currentUser.uid;
      const updates: any = {};

      // Logic to apply item to profile
      if (item.type === 'avatar_frame') {
          updates[`sys/users/profiles/${uid}/current_frame`] = item.value;
      } else if (item.type === 'badge') {
          updates[`sys/users/profiles/${uid}/current_badge`] = item.value; // Store the badge name/id
      } else if (item.type === 'theme') {
          updates[`sys/users/settings/${uid}/custom_theme`] = item.value;
      }

      try {
          await update(ref(db), updates);
          if (!isAuto) alert(`تم تفعيل ${item.name} بنجاح!`);
      } catch (e) {
          console.error(e);
      }
  };

  return (
    <div className="w-full max-w-md mx-auto bg-gray-50 dark:bg-gray-900 min-h-screen pb-6 animate-fade-in" dir={dir}>
      
      {/* Header */}
      <div className="bg-gradient-to-b from-purple-700 to-purple-900 rounded-b-[3rem] p-6 pt-8 text-white shadow-xl relative overflow-hidden">
         <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
         <div className="absolute bottom-0 left-0 w-32 h-32 bg-yellow-400/10 rounded-full blur-2xl -ml-10 -mb-10 pointer-events-none"></div>
         
         <div className="flex justify-between items-start mb-6 relative z-10">
            <button onClick={onBack} className="p-2 bg-white/20 rounded-xl hover:bg-white/30 transition-colors backdrop-blur-md">
               <ArrowRight className="w-5 h-5 text-white" />
            </button>
            <div className="text-right">
               <h1 className="text-2xl font-black tracking-tight">متجر النجوم</h1>
               <p className="text-[10px] text-purple-200 font-bold uppercase tracking-widest opacity-80">Rewards Store</p>
            </div>
         </div>

         <div className="flex items-center justify-between bg-white/10 p-4 rounded-3xl backdrop-blur-md border border-white/20 relative z-10 shadow-lg">
            <div>
               <span className="block text-[10px] text-purple-100 font-bold mb-1">رصيدك الحالي</span>
               <div className="flex items-center gap-2">
                  <Star className="w-8 h-8 text-yellow-300 fill-yellow-300 drop-shadow-md animate-pulse" />
                  <span className="text-4xl font-black tracking-tighter">{points.toLocaleString()}</span>
               </div>
            </div>
            <button 
                onClick={handleAddFreePoints}
                className="bg-yellow-400 text-purple-900 p-3 rounded-2xl shadow-lg hover:scale-105 active:scale-95 transition-all flex flex-col items-center justify-center gap-1"
            >
               <Zap className="w-5 h-5 fill-current" />
               <span className="text-[8px] font-black">+100k</span>
            </button>
         </div>
      </div>

      {/* Items Grid */}
      <div className="p-4 grid grid-cols-2 gap-4 -mt-4 relative z-20">
         {storeItems.map((item) => {
            const owned = myInventory.includes(item.id);
            
            return (
               <div key={item.id} className="bg-white dark:bg-gray-800 p-4 rounded-[2rem] shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center text-center relative overflow-hidden group hover:border-purple-200 transition-colors">
                  {owned && (
                     <div className="absolute top-3 right-3 text-green-500 bg-green-50 rounded-full p-1 shadow-sm z-10">
                        <Check className="w-3 h-3" strokeWidth={4} />
                     </div>
                  )}
                  
                  <div className={`w-20 h-20 rounded-full flex items-center justify-center mb-3 bg-gray-50 dark:bg-gray-700 shadow-inner group-hover:scale-110 transition-transform duration-300`}>
                     {item.icon}
                  </div>
                  
                  <h3 className="font-black text-gray-800 dark:text-white text-sm mb-1">{item.name}</h3>
                  <p className="text-[9px] text-gray-400 font-bold mb-4 h-6 overflow-hidden leading-tight px-2">{item.description}</p>
                  
                  <button 
                    onClick={() => handlePurchase(item)}
                    disabled={purchaseLoading === item.id}
                    className={`w-full py-2.5 rounded-xl text-xs font-black flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-md ${
                        owned 
                        ? 'bg-green-500 text-white hover:bg-green-600' 
                        : 'bg-purple-600 text-white hover:bg-purple-700'
                    }`}
                  >
                     {purchaseLoading === item.id ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                     ) : owned ? (
                        <span>استخدام</span>
                     ) : (
                        <>
                           <span>{item.cost}</span>
                           <Star className="w-3 h-3 fill-current" />
                        </>
                     )}
                  </button>
               </div>
            );
         })}
      </div>

      {/* Info Banner */}
      <div className="px-4 pb-6">
         <div className="bg-indigo-50 dark:bg-indigo-900/20 p-4 rounded-2xl flex items-center gap-3 border border-indigo-100 dark:border-indigo-800">
            <div className="bg-indigo-100 dark:bg-indigo-800 p-2 rounded-full">
                <Sparkles className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <p className="text-xs text-indigo-800 dark:text-indigo-200 leading-relaxed font-bold">
               جرب شراء "إطار نيون" أو "لقب العبقري" وستظهر فوراً في الصفحة الرئيسية!
            </p>
         </div>
      </div>

    </div>
  );
};

export default RewardsStorePage;
