import {Stack} from 'expo-router'
export default function TabsEntryLayout()
{
    return (
        <Stack screenOptions={{headerShown:false}}>
            <Stack.Screen name='(admin)'/>
            <Stack.Screen name='(user)'/>
        </Stack>
    );
}