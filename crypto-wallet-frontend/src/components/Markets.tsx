import React from 'react';
import { Route, Routes } from 'react-router-dom';
import Sidebar2 from '../cryptowallet2/SideBar2';
import ChatBot from './chatbot/ChatBot';
import { Analytics } from './market-pages/Analytics';
import Community from './market-pages/Community';
import Overview from './market-pages/Overview';
import Wallet from './market-pages/Wallet';
import TradeApp from './trade2/TradeApp';


const Markets: React.FC = () => {
  return (
    <div className="flex">
      <Sidebar2 />
      <div className="flex-1 p-8">
        <Routes> 
           <Route path="/" element={<Overview />} />
          <Route path="/wallet" element={<Wallet />} />
          <Route path="/community" element={<Community />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/trade" element={<TradeApp />} />
          <Route path='/chat-bot' element={<ChatBot/>}/>
          
        </Routes>
      </div>
    </div>
  );
};

export default Markets;