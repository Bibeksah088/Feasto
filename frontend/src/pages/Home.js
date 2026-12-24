import React from 'react'
import Header from '../components/Header'
import ExploreMenu from '../components/ExploreMenu'
import { useState } from 'react'
import FoodDisplay from '../components/FoodDisplay'
import MobileApp from '../components/MobileApp'
import Chatbot from '../components/Chatbot'
import PopularPicks from '../components/PopularPicks'
import WhyFeasto from '../components/WhyFeasto'
import SignupBanner from '../components/SignupBanner'

const Home = () => {
  const [category, setCategory] = useState('All');
  const [open, setOpen] = useState(false);

  return (
    <div className='max-w-[1280px] mx-auto'>
      <Header openSearch={() => setOpen(true)}/>
      <PopularPicks setCategory={setCategory}/>
      <WhyFeasto/>
      <SignupBanner/>
      <ExploreMenu category={category} setCategory={setCategory}/>
      <FoodDisplay category={category} setCategory={setCategory}/>
      <MobileApp/>
      <Chatbot resetCategory={() => setCategory("All")} open={open} setOpen={setOpen} />
    </div>
  )
}

export default Home
